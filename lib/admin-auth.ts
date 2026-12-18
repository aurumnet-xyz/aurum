import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

// Password login for /admin. The password lives only in the server env (ADMIN_PASSWORD), never in the
// browser bundle. A successful login sets an httpOnly cookie holding "<expiry>.<hmac>", signed with a key
// derived from the password, so changing the password logs every session out.
export const ADMIN_COOKIE = 'aurum_admin';
const TTL_SEC = 12 * 60 * 60;

const password = () => process.env.ADMIN_PASSWORD || '';
const key = () => createHash('sha256').update(`aurum-admin:${password()}:${process.env.ADMIN_SECRET || ''}`).digest();
const sign = (exp: string) => createHmac('sha256', key()).update(exp).digest('base64url');
const same = (a: string, b: string) => {
  const x = createHash('sha256').update(a).digest(), y = createHash('sha256').update(b).digest();
  return timingSafeEqual(x, y);
};

export const adminConfigured = () => password().length > 0;
export const checkPassword = (p: unknown) => adminConfigured() && same(String(p ?? ''), password());

export async function startSession() {
  const exp = String(Math.floor(Date.now() / 1000) + TTL_SEC);
  (await cookies()).set(ADMIN_COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true, sameSite: 'strict', path: '/', maxAge: TTL_SEC,
    secure: process.env.NODE_ENV === 'production',
  });
}

export async function endSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  if (!adminConfigured()) return false;
  const v = (await cookies()).get(ADMIN_COOKIE)?.value || '';
  const [exp, sig] = v.split('.');
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return false;
  return same(sig, sign(exp));
}

// Slows down password guessing: 5 wrong tries per IP, then a 10-minute pause.
const tries = new Map<string, { n: number; until: number }>();
export function loginBlocked(ip: string) {
  const t = tries.get(ip);
  return !!t && t.n >= 5 && t.until > Date.now();
}
export function loginFailed(ip: string) {
  const t = tries.get(ip);
  const fresh = !t || t.until < Date.now();
  tries.set(ip, { n: fresh ? 1 : t!.n + 1, until: Date.now() + 10 * 60 * 1000 });
}
export const loginOk = (ip: string) => tries.delete(ip);
