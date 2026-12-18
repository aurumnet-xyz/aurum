'use client';
import { useState } from 'react';
import { useNetwork, useWho } from '@/lib/hub';
import { getNet, clean, type Doc } from '@/lib/net';
import { SignInButton } from '@/components/hub/hub-bar';
import { toast } from '@/components/hub/toast';

export function PointsBoard() {
  const net = useNetwork();
  const [who] = useWho();
  const creators = [...net.creators]
    .map(([c, d]) => ({ c, handle: clean(d.handle, 24), bio: clean(d.bio, 160), grove: clean(d.grove, 64), points: net.byCreator.get(c) || 0, agents: Object.keys((d.agents as Doc) || {}).length }))
    .filter((x) => x.handle)
    .sort((a, b) => b.points - a.points || b.agents - a.agents);
  const groves = net.groves.slice().sort((a, b) => b.points - a.points || b.members.length - a.members.length);
  const me = who ? net.creators.get(who.uid) : undefined;
  const myGrove = who ? net.groves.find((g) => g.founder === who.uid) : undefined;

  const join = async (founder: string) => {
    if (!who || !me?.handle) { toast('Save your creator profile on the Agents page first.'); return; }
    try { await getNet().setDoc(`creators/${who.uid}`, { ...me, grove: me.grove === founder ? '' : founder }); toast(me.grove === founder ? 'You left the Grove.' : 'You joined the Grove.'); }
    catch (e) { toast((e as Error).message); }
  };

  return (
    <div className="hub-cols">
      <div className="hub-card">
        <h2>Creators</h2>
        {net.error && <div className="hub-note bad">{net.error}</div>}
        {!net.loaded && <p className="hub-faint">Loading…</p>}
        {net.loaded && creators.length === 0 && <p className="hub-faint">No creators yet.</p>}
        {creators.length > 0 && (
          <div className="hub-table-wrap">
            <table>
              <thead><tr><th>#</th><th>Creator</th><th className="num">Agents</th><th className="num">Points</th></tr></thead>
              <tbody>
                {creators.map((x, i) => (
                  <tr key={x.c}>
                    <td className="hub-faint">{i + 1}</td>
                    <td>@{x.handle}{who?.uid === x.c && <span className="hub-tag" style={{ marginLeft: 6 }}>you</span>}{x.grove && <div className="hub-faint">{net.groves.find((g) => g.founder === x.grove)?.name || ''}</div>}</td>
                    <td className="num">{x.agents}</td>
                    <td className="num"><b>{x.points}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="hub-stack">
        <div className="hub-card">
          <h2>Groves</h2>
          {net.loaded && groves.length === 0 && <p className="hub-faint">No Groves yet. Start the first one below.</p>}
          <ul className="hub-list">
            {groves.map((g) => (
              <li key={g.founder} style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b>{g.name}</b> <span className="hub-tag accent">{g.points} pts</span>
                  {g.about && <div className="hub-faint">{g.about}</div>}
                  <div className="hub-faint">{g.members.length ? g.members.map((m) => `@${m.handle}`).join(', ') : 'No members yet'}</div>
                </div>
                {who && <button type="button" className="hub-btn sm" onClick={() => join(g.founder)}>{me?.grove === g.founder ? 'Leave' : 'Join'}</button>}
              </li>
            ))}
          </ul>
        </div>
        {who ? <GroveForm uid={who.uid} existing={myGrove} /> : (
          <div className="hub-card"><h3>Start or join a Grove</h3><p className="hub-muted">Sign in with your wallet first.</p><SignInButton className="hub-btn fill" /></div>
        )}
      </div>
    </div>
  );
}

function GroveForm({ uid, existing }: { uid: string; existing?: { name: string; about: string } }) {
  const [name, setName] = useState<string | null>(null);
  const [about, setAbout] = useState<string | null>(null);
  const n = name ?? existing?.name ?? '';
  const a = about ?? existing?.about ?? '';
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (clean(n, 40).length < 2) { toast('A Grove name needs at least 2 characters.'); return; }
    try { await getNet().setDoc(`groves/${uid}`, { name: clean(n, 40), about: clean(a, 160) }); toast('Grove saved. Members join it from this page.'); setName(null); setAbout(null); }
    catch (err) { toast((err as Error).message); }
  };
  return (
    <form className="hub-card hub-stack" onSubmit={save}>
      <h3>{existing ? 'Your Grove' : 'Start a Grove'}</h3>
      <label className="hub-field">Name<input type="text" maxLength={40} value={n} onChange={(e) => setName(e.target.value)} /></label>
      <label className="hub-field">About<input type="text" maxLength={160} value={a} onChange={(e) => setAbout(e.target.value)} /></label>
      <div className="hub-row">
        <button type="submit" className="hub-btn">{existing ? 'Save' : 'Start Grove'}</button>
        {existing && <button type="button" className="hub-btn danger" onClick={() => { if (confirm('Close your Grove?')) getNet().deleteDoc(`groves/${uid}`).catch((e) => toast(e.message)); }}>Close Grove</button>}
      </div>
    </form>
  );
}
