// The AI model market, from OpenRouter's public API (no key needed). Cached on the server for an hour.
import { cacheLife } from 'next/cache';

export type Model = {
  id: string;
  name: string;
  lab: string;
  kind: 'text' | 'vision' | 'image' | 'audio';
  ctx: number;
  inM: number; // USD per 1M input tokens
  outM: number; // USD per 1M output tokens
  created: number;
  free: boolean;
};

export type Market = { fetched: string; models: Model[]; labs: number; freeCount: number } | null;

const perM = (v: unknown) => {
  const n = parseFloat(String(v ?? ''));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 1e6 * 1e6) / 1e6 : -1;
};

type Raw = {
  id: string; name?: string; created?: number; context_length?: number;
  pricing?: { prompt?: string; completion?: string };
  architecture?: { input_modalities?: string[]; output_modalities?: string[] };
};

export async function getMarket(): Promise<Market> {
  'use cache';
  cacheLife({ stale: 300, revalidate: 600, expire: 3600 });
  try {
    const r = await fetch('https://openrouter.ai/api/v1/models', { headers: { accept: 'application/json' } });
    if (!r.ok) return null;
    const raw = ((await r.json()) as { data?: Raw[] }).data || [];
    const freeBases = new Set(raw.filter((m) => m.id.endsWith(':free')).map((m) => m.id.replace(/:free$/, '')));
    const models: Model[] = raw
      .filter((m) => !m.id.includes(':') && !m.id.startsWith('~'))
      .map((m) => {
        const [labName, ...rest] = (m.name || m.id).split(': ');
        const outm = m.architecture?.output_modalities || [];
        const inm = m.architecture?.input_modalities || [];
        const kind: Model['kind'] = outm.includes('image') ? 'image' : outm.includes('audio') ? 'audio' : inm.includes('image') ? 'vision' : 'text';
        const inM = perM(m.pricing?.prompt), outM = perM(m.pricing?.completion);
        return {
          id: m.id,
          name: rest.length ? rest.join(': ') : m.name || m.id,
          lab: rest.length ? labName : m.id.split('/')[0],
          kind, ctx: m.context_length || 0, inM, outM, created: m.created || 0,
          free: freeBases.has(m.id) || (inM === 0 && outM === 0),
        };
      })
      .filter((m) => m.inM >= 0 && m.outM >= 0)
      .sort((a, b) => b.created - a.created);
    return {
      fetched: new Date().toISOString(),
      models,
      labs: new Set(models.map((m) => m.lab)).size,
      freeCount: models.filter((m) => m.free).length,
    };
  } catch {
    return null;
  }
}

export const usd = (v: number) => (v === 0 ? 'Free' : v < 0.1 ? `$${+v.toPrecision(3)}` : v < 10 ? `$${v.toFixed(2)}` : `$${+v.toFixed(1)}`);
export const ctxFmt = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n || '—'));
