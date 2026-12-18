import { isAdmin } from '@/lib/admin-auth';
import { cleanCa, cleanX, getSettings, saveSettings } from '@/lib/site-settings';

const denied = () => Response.json({ error: 'Not signed in.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });

export async function GET() {
  if (!(await isAdmin())) return denied();
  return Response.json(await getSettings(), { headers: { 'Cache-Control': 'no-store' } });
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return denied();
  const body = (await req.json().catch(() => ({}))) as { ca?: string; x?: string };
  const ca = cleanCa(body.ca), x = cleanX(body.x);
  if (ca === null) return Response.json({ error: 'CA must be a 0x address (42 characters) or a Solana address.' }, { status: 400 });
  if (x === null) return Response.json({ error: 'X must be a handle like @aurumnet or an x.com link.' }, { status: 400 });
  return Response.json(await saveSettings({ ca, x }), { headers: { 'Cache-Control': 'no-store' } });
}
