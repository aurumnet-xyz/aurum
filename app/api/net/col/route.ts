import { connection, type NextRequest } from 'next/server';
import { currentUid } from '@/lib/net-auth';
import { canReadCol, listCol } from '@/lib/net-db';
import { json } from '@/lib/net-http';

// GET ?col=creators : every document in a collection, as { id: data }.
export async function GET(req: NextRequest) {
  await connection();
  const col = req.nextUrl.searchParams.get('col') || '';
  if (!/^[A-Za-z0-9_.-]+(\/[A-Za-z0-9_.-]+)*$/.test(col) || col.length > 200) return json({ error: 'Bad collection.' }, 400);
  const uid = await currentUid();
  if (!canReadCol(col, uid)) return json({ error: uid ? 'Only the account that owns this can read it.' : 'Sign in with your wallet first.' }, uid ? 403 : 401);
  return json({ docs: Object.fromEntries(listCol(col)) });
}
