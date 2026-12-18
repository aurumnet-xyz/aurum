'use client';
import { useMemo, useState } from 'react';
import type { Model } from '@/lib/market';

const usd = (v: number) => (v === 0 ? 'Free' : v < 0.1 ? `$${+v.toPrecision(3)}` : v < 10 ? `$${v.toFixed(2)}` : `$${+v.toFixed(1)}`);
const ctxFmt = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n || '—'));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (unix: number) => { if (!unix) return '—'; const d = new Date(unix * 1000); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

type Key = 'name' | 'lab' | 'inM' | 'outM' | 'ctx' | 'created';
const KINDS = { all: 'All', text: 'Text', vision: 'Vision', image: 'Image out', free: 'Free' } as const;

export function PriceTable({ models }: { models: Model[] }) {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<keyof typeof KINDS>('all');
  const [sort, setSort] = useState<{ k: Key; asc: boolean }>({ k: 'created', asc: false });
  const [shown, setShown] = useState(60);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = models.filter((m) =>
      (!s || `${m.name} ${m.lab} ${m.id}`.toLowerCase().includes(s)) &&
      (kind === 'all' || (kind === 'free' ? m.free : m.kind === kind)));
    const dir = sort.asc ? 1 : -1;
    return list.sort((a, b) => {
      const x = a[sort.k], y = b[sort.k];
      return (typeof x === 'string' ? x.localeCompare(y as string) : (x as number) - (y as number)) * dir;
    });
  }, [models, q, kind, sort]);

  const th = (k: Key, label: string, num = false) => (
    <th className={num ? 'num' : undefined} aria-sort={sort.k === k ? (sort.asc ? 'ascending' : 'descending') : undefined}>
      <button type="button" onClick={() => setSort((s) => ({ k, asc: s.k === k ? !s.asc : k === 'name' || k === 'lab' || k === 'inM' || k === 'outM' }))}>
        {label}{sort.k === k ? (sort.asc ? ' ↑' : ' ↓') : ''}
      </button>
    </th>
  );

  return (
    <div className="hub-stack">
      <div className="hub-row">
        <input type="search" aria-label="Search models" placeholder="Search models or labs" value={q} onChange={(e) => { setQ(e.target.value); setShown(60); }} style={{ flex: 1, minWidth: 200 }} />
        <div className="hub-seg" role="group" aria-label="Kind">
          {(Object.keys(KINDS) as (keyof typeof KINDS)[]).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setShown(60); }}>{KINDS[k]}</button>)}
        </div>
      </div>
      <div className="hub-table-wrap" style={{ maxHeight: 640 }}>
        <table>
          <thead><tr>{th('name', 'Model')}{th('lab', 'Lab')}{th('inM', 'Input / 1M', true)}{th('outM', 'Output / 1M', true)}{th('ctx', 'Context', true)}{th('created', 'Released', true)}</tr></thead>
          <tbody>
            {rows.slice(0, shown).map((m) => (
              <tr key={m.id}>
                <td><b>{m.name}</b>{m.free && <span className="hub-tag accent" style={{ marginLeft: 6 }}>free</span>}<div className="hub-faint">{m.id}</div></td>
                <td className="hub-muted">{m.lab}</td>
                <td className="num">{usd(m.inM)}</td>
                <td className="num">{usd(m.outM)}</td>
                <td className="num">{ctxFmt(m.ctx)}</td>
                <td className="num hub-muted">{day(m.created)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="hub-row">
        <span className="hub-faint">{Math.min(shown, rows.length)} of {rows.length} models</span>
        {shown < rows.length && <button type="button" className="hub-btn sm" onClick={() => setShown((n) => n + 100)}>Show more</button>}
      </div>
    </div>
  );
}
