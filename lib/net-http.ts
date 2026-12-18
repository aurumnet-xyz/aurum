import { headers } from 'next/headers';

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Writes must come from this site's own pages (the cookie is SameSite=Lax; this checks the Origin too). */
export async function sameOrigin() {
  const h = await headers();
  const origin = h.get('origin');
  if (!origin) return true;
  const host = (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].trim().toLowerCase();
  try { return new URL(origin).host.toLowerCase() === host; } catch { return false; }
}
