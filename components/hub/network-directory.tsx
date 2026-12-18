'use client';
import { useMemo, useState } from 'react';
import { useNetwork, useWho } from '@/lib/hub';
import { TIERS } from '@/lib/ai';
import { RunBox } from '@/components/hub/run-box';
import { usePeers } from '@/components/hub/hub-bar';

export function NetworkDirectory() {
  const net = useNetwork();
  const [who] = useWho();
  const peers = usePeers();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'top' | 'new'>('top');
  const [open, setOpen] = useState<string | null>(null);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return net.agents
      .filter((a) => !s || `${a.name} ${a.job} ${a.handle}`.toLowerCase().includes(s))
      .sort((a, b) => (sort === 'new' ? b.at - a.at : (net.byAgent.get(`${b.c}|${b.aid}`) || 0) - (net.byAgent.get(`${a.c}|${a.aid}`) || 0) || b.at - a.at));
  }, [net.agents, net.byAgent, q, sort]);

  return (
    <div className="hub-cols">
      <div className="hub-stack">
        <div className="hub-row">
          <input type="search" aria-label="Search agents" placeholder="Search agents, jobs or creators" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
          <div className="hub-seg" role="group" aria-label="Sort">
            <button type="button" aria-pressed={sort === 'top'} onClick={() => setSort('top')}>Most run</button>
            <button type="button" aria-pressed={sort === 'new'} onClick={() => setSort('new')}>Newest</button>
          </div>
        </div>
        {net.error && <div className="hub-note bad">{net.error}</div>}
        {!net.loaded && !net.error && <p className="hub-faint">Loading the network…</p>}
        {net.loaded && list.length === 0 && (
          <div className="hub-card"><p className="hub-muted" style={{ margin: 0 }}>{net.agents.length ? 'No agent matches that search.' : <>No published agents yet. <a className="hub-link" href="/hub/agents">Launch the first one</a>.</>}</p></div>
        )}
        {list.map((a) => {
          const k = `${a.c}|${a.aid}`;
          const own = who?.uid === a.c;
          return (
            <div key={k} className="hub-card">
              <div className="hub-row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <span className="hub-face">{a.face}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="hub-row" style={{ gap: 6 }}>
                    <b>{a.name}</b>
                    <span className="hub-tag">{TIERS[a.tier].human}</span>
                    <span className="hub-tag accent">{net.byAgent.get(k) || 0} pts</span>
                    {own && <span className="hub-tag">yours</span>}
                  </div>
                  <div className="hub-faint">by @{a.handle}</div>
                  <p className="hub-muted" style={{ margin: '6px 0 0', fontSize: 14 }}>{a.job}</p>
                </div>
                <button type="button" className="hub-btn sm" onClick={() => setOpen(open === k ? null : k)}>{open === k ? 'Close' : 'Run'}</button>
              </div>
              {open === k && <RunBox agent={{ ...a, limit: 20 }} runKey={`net:${k}`} origin={own ? undefined : { c: a.c, aid: a.aid }} />}
              {open === k && !who && !own && <p className="hub-faint" style={{ marginTop: 8 }}>Sign in with your wallet so your run counts as a point for @{a.handle}.</p>}
            </div>
          );
        })}
      </div>

      <div className="hub-stack">
        <div className="hub-card">
          <h2>Online now</h2>
          <p className="hub-faint">Everyone with the hub open, under a random name made fresh for each visit. Nothing is stored.</p>
          <ul className="hub-list">
            {peers.slice().sort((a, b) => Number(b.isMe) - Number(a.isMe) || b.at - a.at).map((p) => (
              <li key={p.key}><span className="hub-dot on" /><b>{p.name}</b>{p.isMe && <span className="hub-tag">you</span>}<span className="hub-faint" style={{ marginLeft: 'auto' }}>{p.page.replace('/hub', '') || '/'}</span></li>
            ))}
          </ul>
        </div>
        <div className="hub-card">
          <h2>How it works</h2>
          <ol className="hub-muted" style={{ paddingLeft: 18, margin: 0, fontSize: 14 }}>
            <li>Launch an agent: a name, a job, a face, a brain and a daily limit.</li>
            <li>Publish it from <a className="hub-link" href="/hub/agents">your agents</a>.</li>
            <li>Anyone runs it here, on their own AI account.</li>
            <li>You earn one point per other person, per agent, per day.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
