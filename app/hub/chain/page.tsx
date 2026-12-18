import { Suspense } from 'react';
import { getChainStats, big } from '@/lib/chain';
import { EXPLORER, USDG } from '@/lib/chain-config';
import { AutoRefresh } from '@/components/hub/auto-refresh';

export const metadata = { title: 'Robinhood Chain' };

async function Stats() {
  const s = await getChainStats();
  if (!s) return <div className="hub-note bad">The Robinhood Chain RPC could not be reached just now. Refresh the page in a minute.</div>;
  const max = Math.max(1, ...s.recent.map((b) => b.tx));
  return (
    <>
      <div className="hub-stats">
        <div className="hub-stat"><b>{s.block.toLocaleString('en-US')}</b><span>latest block</span></div>
        <div className="hub-stat"><b>{s.avgBlockSec.toFixed(2)}s</b><span>average block time</span></div>
        <div className="hub-stat"><b>{s.tps.toFixed(1)}</b><span>transactions / second</span></div>
        <div className="hub-stat"><b>{+s.gasGwei.toFixed(4)} gwei</b><span>gas price</span></div>
      </div>

      <div className="hub-cols">
        <div className="hub-card">
          <h2>Last {s.recent.length} blocks</h2>
          <div className="hub-bars" role="img" aria-label={`Transactions per block over the last ${s.recent.length} blocks, up to ${max}`}>
            {s.recent.slice().reverse().map((b) => <i key={b.n} style={{ height: `${(b.tx / max) * 100}%` }} title={`Block ${b.n}: ${b.tx} tx`} />)}
          </div>
          <p className="hub-faint" style={{ marginTop: 10 }}>Transactions per block, oldest on the left. Busiest: {max} tx.</p>
          <ul className="hub-list">
            {s.recent.slice(0, 6).map((b) => (
              <li key={b.n}><a className="hub-link" href={`${EXPLORER}/block/${b.n}`} target="_blank" rel="noopener noreferrer">#{b.n.toLocaleString('en-US')}</a><span className="hub-muted">{b.tx} tx</span></li>
            ))}
          </ul>
        </div>
        <div className="hub-stack">
          <div className="hub-card">
            <h2>USDG</h2>
            <p className="hub-muted">{USDG.name}, the dollar stablecoin on Robinhood Chain.</p>
            <div className="hub-stats" style={{ marginBottom: 0 }}>
              <div className="hub-stat"><b>${big(s.usdg.supply)}</b><span>total supply</span></div>
              {s.usdg.spanSec > 0 && <div className="hub-stat"><b>{s.usdg.transfers.toLocaleString('en-US')}</b><span>transfers, last {Math.round(s.usdg.spanSec / 60)} min</span></div>}
              {s.usdg.spanSec > 0 && <div className="hub-stat"><b>${big(s.usdg.volume)}</b><span>moved, last {Math.round(s.usdg.spanSec / 60)} min</span></div>}
            </div>
            <p className="hub-faint" style={{ marginTop: 10 }}><a className="hub-link" href={`${EXPLORER}/token/${USDG.address}`} target="_blank" rel="noopener noreferrer">{USDG.address}</a></p>
          </div>
          {s.token && (
            <div className="hub-card">
              <h2>{s.token.name} ({s.token.symbol})</h2>
              <div className="hub-stats" style={{ marginBottom: 0 }}><div className="hub-stat"><b>{big(s.token.supply)}</b><span>total supply</span></div></div>
              <p className="hub-faint" style={{ marginTop: 10 }}><a className="hub-link" href={`${EXPLORER}/token/${s.token.address}`} target="_blank" rel="noopener noreferrer">{s.token.address}</a></p>
            </div>
          )}
        </div>
      </div>
      <p className="hub-faint" style={{ marginTop: 14 }}>Source: Robinhood Chain public RPC (chain id 4663), read {s.fetched.slice(0, 19).replace('T', ' ')} UTC. Updates on its own every 15 seconds.</p>
      <AutoRefresh sec={15} />
    </>
  );
}

export default function ChainPage() {
  return (
    <>
      <h1>Robinhood Chain</h1>
      <p className="hub-lede">Blocks, gas and throughput on Robinhood Chain, and its dollar, USDG, read straight from the public RPC.</p>
      <Suspense fallback={<p className="hub-faint">Reading the chain…</p>}>
        <Stats />
      </Suspense>
    </>
  );
}
