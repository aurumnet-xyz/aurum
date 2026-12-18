import { connection, type NextRequest } from 'next/server';
import { currentUid } from '@/lib/net-auth';
import { canReadCol, canWrite, colOf, deleteDoc, getDoc, NetRuleError, setDoc, validPath, writeAllowed } from '@/lib/net-db';
import { json, sameOrigin } from '@/lib/net-http';

// GET / PUT {data} / DELETE ?path=creators/0x... : one document.
async function target(req: NextRequest) {
  const p = req.nextUrl.searchParams.get('path');
  return validPath(p) ? p : null;
}

export async function GET(req: NextRequest) {
  await connection();
  const p = await target(req);
  if (!p) return json({ error: 'Bad path.' }, 400);
  const uid = await currentUid();
  if (!canReadCol(colOf(p), uid)) return json({ error: 'Not allowed.' }, uid ? 403 : 401);
  return json({ data: getDoc(p) ?? null });
}

async function writeCheck(req: NextRequest) {
  if (!(await sameOrigin())) return { err: json({ error: 'Wrong origin.' }, 403) };
  const p = await target(req);
  if (!p) return { err: json({ error: 'Bad path.' }, 400) };
  const uid = await currentUid();
  if (!uid) return { err: json({ error: 'Sign in with your wallet first.' }, 401) };
  if (!canWrite(p, uid)) return { err: json({ error: 'Only the account that owns this can change it.' }, 403) };
  if (!writeAllowed(uid)) return { err: json({ error: 'Too many changes at once. Wait a minute, then try again.' }, 429) };
  return { p, uid };
}

export async function PUT(req: NextRequest) {
  const c = await writeCheck(req);
  if (c.err) return c.err;
  const body = (await req.json().catch(() => null)) as { data?: unknown } | null;
  try {
    return json({ data: setDoc(c.p!, body?.data, c.uid!) });
  } catch (e) {
    if (e instanceof NetRuleError) return json({ error: e.message }, e.status);
    throw e;
  }
}

export async function DELETE(req: NextRequest) {
  const c = await writeCheck(req);
  if (c.err) return c.err;
  deleteDoc(c.p!);
  return json({ ok: true });
}
