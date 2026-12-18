import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Site settings the admin can change without a redeploy: the token contract address (CA) and the X account
// shown in the navbar. Kept as one small JSON file outside the release folder, so deploys never reset it.
// Server: AURUM_DATA_DIR=/opt/aurum/data (set by infra/vps/setup.sh). Local: ./.data
export type SiteSettings = { ca: string; x: string; updatedAt: string | null };

const EMPTY: SiteSettings = { ca: '', x: '', updatedAt: null };
const dir = () => process.env.AURUM_DATA_DIR || path.join(process.cwd(), '.data');
const file = () => path.join(dir(), 'settings.json');

export async function getSettings(): Promise<SiteSettings> {
  try {
    const j = JSON.parse(await readFile(file(), 'utf8')) as Partial<SiteSettings>;
    return { ca: typeof j.ca === 'string' ? j.ca : '', x: typeof j.x === 'string' ? j.x : '', updatedAt: j.updatedAt ?? null };
  } catch {
    return EMPTY;
  }
}

export async function saveSettings(s: { ca: string; x: string }): Promise<SiteSettings> {
  const next: SiteSettings = { ca: s.ca, x: s.x, updatedAt: new Date().toISOString() };
  await mkdir(dir(), { recursive: true });
  const tmp = file() + '.tmp';
  await writeFile(tmp, JSON.stringify(next, null, 2));
  await rename(tmp, file()); // atomic: readers never see half a file
  return next;
}

// An EVM address (0x + 40 hex) or a Solana-style base58 address (32–44 chars). Empty clears it.
export function cleanCa(v: unknown): string | null {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (/^0x[0-9a-fA-F]{40}$/.test(s)) return s;
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return s;
  return null;
}

// Accepts @handle, handle, or an x.com / twitter.com link; stores https://x.com/<handle>. Empty clears it.
export function cleanX(v: unknown): string | null {
  const s = String(v ?? '').trim();
  if (!s) return '';
  const m = s.match(/^(?:https?:\/\/)?(?:www\.)?(?:x|twitter)\.com\/@?([A-Za-z0-9_]{1,15})\/?(?:[?#].*)?$/i) || s.match(/^@?([A-Za-z0-9_]{1,15})$/);
  return m ? `https://x.com/${m[1]}` : null;
}
