import { connection } from 'next/server';
import { currentUid, signIn, signOut, signInAllowed, SignInError } from '@/lib/net-auth';
import { json, sameOrigin } from '@/lib/net-http';

// GET: who is signed in. POST {message, signature}: sign in with a SIWE signature. DELETE: sign out.
export async function GET() {
  await connection();
  const uid = await currentUid();
  return json({ uid, address: uid });
}

export async function POST(req: Request) {
  if (!(await sameOrigin())) return json({ error: 'Wrong origin.' }, 403);
  if (!(await signInAllowed())) return json({ error: 'Too many sign-ins from this connection. Wait a few minutes, then try again.' }, 429);
  const body = (await req.json().catch(() => ({}))) as { message?: unknown; signature?: unknown };
  try {
    const uid = await signIn(body.message, body.signature);
    return json({ uid, address: uid });
  } catch (e) {
    if (e instanceof SignInError) return json({ error: e.message }, 401);
    throw e;
  }
}

export async function DELETE() {
  if (!(await sameOrigin())) return json({ error: 'Wrong origin.' }, 403);
  await signOut();
  return json({ uid: null });
}
