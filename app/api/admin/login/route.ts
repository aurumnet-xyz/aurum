import { adminConfigured, checkPassword, loginBlocked, loginFailed, loginOk, startSession } from '@/lib/admin-auth';

export async function POST(req: Request) {
  if (!adminConfigured()) return Response.json({ error: 'Admin is not set up: ADMIN_PASSWORD is missing on the server.' }, { status: 503 });
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  if (loginBlocked(ip)) return Response.json({ error: 'Too many wrong tries. Wait 10 minutes.' }, { status: 429 });
  const body = await req.json().catch(() => ({}));
  if (!checkPassword((body as { password?: string }).password)) {
    loginFailed(ip);
    await new Promise((r) => setTimeout(r, 600));
    return Response.json({ error: 'Wrong password.' }, { status: 401 });
  }
  loginOk(ip);
  await startSession();
  return Response.json({ ok: true });
}
