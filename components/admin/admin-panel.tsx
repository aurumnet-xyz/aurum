'use client';
import { useEffect, useState } from 'react';
import { AurumMark } from '@/components/brand/logo';

type Settings = { ca: string; x: string; updatedAt: string | null };
type State = { kind: 'loading' } | { kind: 'login' } | { kind: 'ready'; s: Settings };

const handleOf = (url: string) => url.replace(/^https:\/\/x\.com\//, '');

export function AdminPanel() {
  const [st, setSt] = useState<State>({ kind: 'loading' });

  const fetchState = async (): Promise<State> => {
    const r = await fetch('/api/admin/settings', { cache: 'no-store' });
    return r.ok ? { kind: 'ready', s: await r.json() } : { kind: 'login' };
  };
  const load = async () => setSt(await fetchState());
  useEffect(() => {
    let live = true;
    fetchState()
      .catch((): State => ({ kind: 'login' }))
      .then((next) => { if (live) setSt(next); });
    return () => { live = false; };
  }, []);

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <AurumMark className="size-36" />
        <div>
          <div className="hub-eyebrow" style={{ margin: 0 }}>Aurum</div>
          <h1 style={{ margin: 0 }}>Admin</h1>
        </div>
      </div>
      {st.kind === 'loading' && <p className="hub-faint">Checking your session…</p>}
      {st.kind === 'login' && <Login onDone={load} />}
      {st.kind === 'ready' && <Editor initial={st.s} onSaved={(s) => setSt({ kind: 'ready', s })} onLogout={() => setSt({ kind: 'login' })} />}
    </>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: pw }) });
    setBusy(false);
    if (r.ok) { setPw(''); onDone(); } else setErr((await r.json().catch(() => ({}))).error || 'Could not sign in.');
  };
  return (
    <form className="hub-card" onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 style={{ margin: 0 }}>Sign in</h2>
      <label className="hub-field">
        Password
        <input type="password" autoComplete="current-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} required />
      </label>
      {err && <div className="hub-note bad" role="alert" style={{ margin: 0 }}>{err}</div>}
      <button className="hub-btn fill" type="submit" disabled={busy || !pw}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}

function Editor({ initial, onSaved, onLogout }: { initial: Settings; onSaved: (s: Settings) => void; onLogout: () => void }) {
  const [ca, setCa] = useState(initial.ca);
  const [x, setX] = useState(initial.x ? '@' + handleOf(initial.x) : '');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const r = await fetch('/api/admin/settings', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ca, x }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.status === 401) return onLogout();
    if (!r.ok) return setMsg({ ok: false, text: j.error || 'Could not save.' });
    onSaved(j);
    setCa(j.ca); setX(j.x ? '@' + handleOf(j.x) : '');
    setMsg({ ok: true, text: 'Saved. The navbar shows it within a few seconds, no redeploy needed.' });
  };
  const logout = async () => { await fetch('/api/admin/logout', { method: 'POST' }); onLogout(); };

  return (
    <form className="hub-card" onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>Navbar</h2>
        <button type="button" className="hub-btn sm" onClick={logout}>Sign out</button>
      </div>
      <label className="hub-field">
        CA (token contract address)
        <input type="text" spellCheck={false} placeholder="0x… (leave empty to show “CA: soon”)" value={ca} onChange={(e) => setCa(e.target.value)} style={{ fontFamily: 'ui-monospace, monospace' }} />
      </label>
      <label className="hub-field">
        X account
        <input type="text" spellCheck={false} placeholder="@aurumnet or https://x.com/aurumnet" value={x} onChange={(e) => setX(e.target.value)} />
      </label>
      {msg && <div className={`hub-note ${msg.ok ? '' : 'bad'}`} role="status" style={{ margin: 0 }}>{msg.text}</div>}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <button className="hub-btn fill" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <a className="hub-btn" href="/" target="_blank" rel="noopener noreferrer">View site</a>
        {initial.updatedAt && <span className="hub-faint" style={{ fontSize: 13 }}>Last saved {new Date(initial.updatedAt).toLocaleString()}</span>}
      </div>
    </form>
  );
}
