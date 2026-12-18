import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { verifyMessage, getAddress } from 'viem';
import { generateSiweNonce, parseSiweMessage } from 'viem/siwe';

// Sign-In with Ethereum, checked on this server. The browser asks for a one-time nonce, the wallet signs a
// standard SIWE message with it (free, no transaction), and this server checks the signature, the domain
// and the nonce. A good signature sets an httpOnly cookie "<address>.<expiry>.<hmac>" for 30 days.
const NONCE_COOKIE = 'aurum_nonce';
const SESSION_COOKIE = 'aurum_net';
const NONCE_TTL = 10 * 60;
const SESSION_TTL = 30 * 24 * 60 * 60;

const secret = () => {
  const s = process.env.NET_SECRET || process.env.ADMIN_SECRET || '';
  if (!s && process.env.NODE_ENV === 'production') throw new Error('NET_SECRET is not set');
  return createHash('sha256').update(`aurum-net:${s || 'dev-only'}`).digest();
};
const mac = (v: string) => createHmac('sha256', secret()).update(v).digest('base64url');
const same = (a: string, b: string) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
const secure = () => process.env.NODE_ENV === 'production';
const now = () => Math.floor(Date.now() / 1000);

export async function newNonce() {
  const nonce = generateSiweNonce();
  const exp = String(now() + NONCE_TTL);
  (await cookies()).set(NONCE_COOKIE, `${nonce}.${exp}.${mac(`n:${nonce}.${exp}`)}`, {
    httpOnly: true, sameSite: 'strict', path: '/api/net', maxAge: NONCE_TTL, secure: secure(),
  });
  return nonce;
}

/** The host the browser used, as Caddy passes it on. */
async function requestHost() {
  const h = await headers();
  return (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].trim().toLowerCase();
}

export class SignInError extends Error {}

export async function signIn(message: unknown, signature: unknown): Promise<string> {
  if (typeof message !== 'string' || message.length > 2000 || typeof signature !== 'string' || !/^0x[0-9a-fA-F]+$/.test(signature)) {
    throw new SignInError('The sign-in message is not valid.');
  }
  const jar = await cookies();
  const [nonce, exp, sig] = (jar.get(NONCE_COOKIE)?.value || '').split('.');
  if (!nonce || !exp || !sig || Number(exp) < now() || !same(sig, mac(`n:${nonce}.${exp}`))) {
    throw new SignInError('The sign-in took too long. Please try again.');
  }
  const m = parseSiweMessage(message);
  const host = await requestHost();
  if (!m.address || !m.domain || m.domain.toLowerCase() !== host) throw new SignInError('This sign-in message was made for another site.');
  if (m.nonce !== nonce) throw new SignInError('The sign-in took too long. Please try again.');
  if (m.expirationTime && m.expirationTime.getTime() < Date.now()) throw new SignInError('The sign-in message has expired.');
  if (m.issuedAt && Math.abs(m.issuedAt.getTime() - Date.now()) > NONCE_TTL * 1000) throw new SignInError('Your computer clock looks wrong. Fix it, then try again.');
  const ok = await verifyMessage({ address: getAddress(m.address), message, signature: signature as `0x${string}` }).catch(() => false);
  if (!ok) throw new SignInError('The signature does not match the wallet.');
  jar.delete({ name: NONCE_COOKIE, path: '/api/net' });
  const uid = m.address.toLowerCase();
  const until = String(now() + SESSION_TTL);
  jar.set(SESSION_COOKIE, `${uid}.${until}.${mac(`s:${uid}.${until}`)}`, {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: SESSION_TTL, secure: secure(),
  });
  return uid;
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in wallet (lowercase address), or null. */
export async function currentUid(): Promise<string | null> {
  const [uid, until, sig] = ((await cookies()).get(SESSION_COOKIE)?.value || '').split('.');
  if (!uid || !until || !sig || !/^0x[0-9a-f]{40}$/.test(uid) || Number(until) < now()) return null;
  return same(sig, mac(`s:${uid}.${until}`)) ? uid : null;
}

// 20 sign-in attempts per IP per 10 minutes.
const tries = new Map<string, { n: number; reset: number }>();
export async function signInAllowed() {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const t = Date.now(), e = tries.get(ip);
  if (!e || e.reset < t) { tries.set(ip, { n: 1, reset: t + 600_000 }); return true; }
  e.n += 1;
  return e.n <= 20;
}
