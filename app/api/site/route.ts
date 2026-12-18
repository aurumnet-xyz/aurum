import { connection } from 'next/server';
import { getSettings } from '@/lib/site-settings';

// Public: the CA and X link for the navbar.
export async function GET() {
  await connection();
  const { ca, x } = await getSettings();
  return Response.json({ ca, x }, { headers: { 'Cache-Control': 'public, max-age=15' } });
}
