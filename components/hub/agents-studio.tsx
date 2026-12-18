'use client';
import { useState } from 'react';
import {
  FACES, STYLES, TONES, WORDS, TEMPLATES, HANDLE, MAX_PUBLISHED, newId, useMyAgents, useWho, useCol, type Agent,
} from '@/lib/hub';
import { TIERS, type Tier } from '@/lib/ai';
import { getNet, clean, type Doc } from '@/lib/net';
import { RunBox } from '@/components/hub/run-box';
import { SignInButton } from '@/components/hub/hub-bar';
import { toast } from '@/components/hub/toast';

// the id and time are set on save, so nothing random or time-based runs while rendering
const blank = (): Agent => ({ ...TEMPLATES[0], name: '', job: '', id: '', created: 0 });

function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <div className="hub-field" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: 'var(--hub-muted)' }}>
      <span>{label}</span>
      <div className="hub-seg" role="group" aria-label={label}>
        {(Object.keys(options) as T[]).map((k) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}>{options[k]}</button>)}
      </div>
    </div>
  );
}

export function AgentsStudio() {
  const [who] = useWho();
  const mine = useMyAgents(who);
  const [draft, setDraft] = useState<Agent>(blank);
  const [open, setOpen] = useState<string | null>(null);
  const set = <K extends keyof Agent>(k: K, v: Agent[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const tierNames = Object.fromEntries((Object.keys(TIERS) as Tier[]).map((t) => [t, TIERS[t].human])) as Record<Tier, string>;
  const lengthNames = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, `~${v} words`])) as Record<keyof typeof WORDS, string>;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clean(draft.name) || !clean(draft.job)) { toast('Give the agent a name and a job.'); return; }
    try {
      const a = { ...draft, id: draft.id || newId(), created: draft.created || Date.now(), name: clean(draft.name, 60), job: clean(draft.job, 600), limit: Math.min(500, Math.max(1, draft.limit | 0)) };
      await mine.save(a);
      toast(`${a.name} is saved.`); setOpen(a.id); setDraft(blank());
    } catch (err) { toast((err as Error).message); }
  };

  return (
    <div className="hub-cols">
      <div className="hub-stack">
        <form className="hub-card hub-stack" onSubmit={save}>
          <h2>New agent</h2>
          <div>
            <div className="hub-faint" style={{ marginBottom: 6 }}>Start from a template</div>
            <div className="hub-row">
              {TEMPLATES.map((t) => (
                <button key={t.name} type="button" className="hub-btn sm" onClick={() => setDraft({ ...t, id: newId(), created: Date.now() })}>{t.face} {t.name}</button>
              ))}
            </div>
          </div>
          <label className="hub-field">Name<input type="text" maxLength={60} value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Research scout" /></label>
          <label className="hub-field">Job<textarea maxLength={600} value={draft.job} onChange={(e) => set('job', e.target.value)} placeholder="What should it do, for whom, and what does a good answer look like?" /></label>
          <div className="hub-field" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: 'var(--hub-muted)' }}>
            <span>Face</span>
            <div className="hub-faces" role="group" aria-label="Face">
              {FACES.map((f) => <button key={f} type="button" aria-pressed={draft.face === f} onClick={() => set('face', f)} aria-label={`Face ${f}`}>{f}</button>)}
            </div>
          </div>
          <Seg label="Thinking power" value={draft.tier} options={tierNames} onChange={(v) => set('tier', v)} />
          <Seg label="Answer format" value={draft.style} options={STYLES} onChange={(v) => set('style', v)} />
          <Seg label="Tone" value={draft.tone} options={TONES} onChange={(v) => set('tone', v)} />
          <Seg label="Length" value={draft.length} options={lengthNames} onChange={(v) => set('length', v)} />
          <label className="hub-field" style={{ maxWidth: 220 }}>Daily limit (runs per day)<input type="number" min={1} max={500} value={draft.limit} onChange={(e) => set('limit', Number(e.target.value))} /></label>
          <div className="hub-row"><button type="submit" className="hub-btn fill">Save agent</button></div>
        </form>
      </div>

      <div className="hub-stack">
        <CreatorProfile />
        <div className="hub-card">
          <h2>Your agents</h2>
          {!who && <p className="hub-faint">Saved in this browser until you sign in; signed in, they are saved to your account.</p>}
          {mine.loading && <p className="hub-faint">Loading…</p>}
          {!mine.loading && mine.agents.length === 0 && <p className="hub-faint">No agents yet. Make one on the left.</p>}
          <ul className="hub-list">
            {mine.agents.map((a) => (
              <li key={a.id} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <div className="hub-row" style={{ flexWrap: 'nowrap' }}>
                  <span className="hub-face">{a.face}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b>{a.name}</b> <span className="hub-tag">{TIERS[a.tier]?.human}</span>
                    <div className="hub-faint" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.job}</div>
                  </div>
                </div>
                <div className="hub-row" style={{ marginTop: 8 }}>
                  <button type="button" className="hub-btn sm" onClick={() => setOpen(open === a.id ? null : a.id)}>{open === a.id ? 'Close' : 'Run'}</button>
                  <button type="button" className="hub-btn sm" onClick={() => { setDraft({ ...a }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
                  <PublishButton agent={a} />
                  <button type="button" className="hub-btn sm danger" onClick={() => { if (confirm(`Delete ${a.name}?`)) mine.remove(a.id).catch((e) => toast(e.message)); }}>Delete</button>
                </div>
                {open === a.id && <RunBox agent={a} runKey={`mine:${a.id}`} />}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function useMyCreator() {
  const [who] = useWho();
  const { docs } = useCol('creators');
  const doc = who && docs ? (docs.get(who.uid) as Doc | undefined) : undefined;
  return { who, doc, loaded: !!docs };
}

function CreatorProfile() {
  const { who, doc, loaded } = useMyCreator();
  const [handle, setHandle] = useState<string | null>(null);
  const [bio, setBio] = useState<string | null>(null);
  if (!who) {
    return (
      <div className="hub-card">
        <h2>Publish to the network</h2>
        <p className="hub-muted">Sign in with your wallet to publish agents and earn points. It is a free signed message, never a transaction.</p>
        <SignInButton className="hub-btn fill" />
      </div>
    );
  }
  const h = handle ?? clean(doc?.handle, 24);
  const b = bio ?? clean(doc?.bio, 160);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!HANDLE.test(h)) { toast('A handle is 2 to 24 letters, digits, dots, dashes or underscores.'); return; }
    try {
      await getNet().setDoc(`creators/${who.uid}`, { ...(doc || {}), handle: h, bio: clean(b, 160), agents: (doc?.agents as Doc) || {}, grove: doc?.grove || '' });
      toast('Profile saved.'); setHandle(null); setBio(null);
    } catch (err) { toast((err as Error).message); }
  };
  return (
    <form className="hub-card hub-stack" onSubmit={save}>
      <h2>Your creator profile</h2>
      {!loaded ? <p className="hub-faint">Loading…</p> : (
        <>
          <label className="hub-field">Handle<input type="text" value={h} maxLength={24} onChange={(e) => setHandle(e.target.value)} placeholder="your-handle" /></label>
          <label className="hub-field">About you<input type="text" value={b} maxLength={160} onChange={(e) => setBio(e.target.value)} placeholder="One line" /></label>
          <div className="hub-row"><button type="submit" className="hub-btn">Save profile</button>{doc?.handle ? <span className="hub-faint">Published as @{clean(doc.handle, 24)}</span> : <span className="hub-faint">Needed before you publish.</span>}</div>
        </>
      )}
    </form>
  );
}

function PublishButton({ agent }: { agent: Agent }) {
  const { who, doc } = useMyCreator();
  if (!who) return null;
  const agents = ((doc?.agents as Record<string, Doc>) || {});
  const live = !!agents[agent.id];
  const toggle = async () => {
    if (!doc?.handle) { toast('Save your creator profile with a handle first.'); return; }
    const next = { ...agents };
    if (live) delete next[agent.id];
    else {
      if (Object.keys(next).length >= MAX_PUBLISHED) { toast(`You can publish up to ${MAX_PUBLISHED} agents.`); return; }
      next[agent.id] = { name: agent.name, job: agent.job, face: agent.face, tier: agent.tier, style: agent.style, tone: agent.tone, length: agent.length, at: Date.now() };
    }
    try { await getNet().setDoc(`creators/${who.uid}`, { ...doc, agents: next }); toast(live ? `${agent.name} is no longer published.` : `${agent.name} is live on the network.`); }
    catch (e) { toast((e as Error).message); }
  };
  return <button type="button" className="hub-btn sm" onClick={toggle}>{live ? 'Unpublish' : 'Publish'}</button>;
}
