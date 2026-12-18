'use client';
// Agents, the network's live data, Spore-style points and Groves, as React hooks.
import { useEffect, useMemo, useState } from 'react';
import { getNet, today, clean, type Doc, type Who } from '@/lib/net';
import { sample, type Tier, type Msg } from '@/lib/ai';

export type Agent = {
  id: string;
  name: string;
  job: string;
  face: string; // one of FACES
  tier: Tier;
  style: keyof typeof STYLES;
  tone: keyof typeof TONES;
  length: keyof typeof WORDS;
  limit: number; // runs per day on this browser
  created: number;
};

export const FACES = ['🦊', '🦉', '🐙', '🤖', '🦄', '🐝', '🌱', '🛰️'];
export const STYLES = { brief: 'Short brief', bullets: 'Bullet points', table: 'Table', email: 'Ready-to-send message' } as const;
export const TONES = { plain: 'Plain', friendly: 'Friendly', formal: 'Formal' } as const;
export const WORDS = { short: 120, medium: 300, long: 700 } as const;
export const HANDLE = /^[A-Za-z0-9_.-]{2,24}$/;
export const MAX_PUBLISHED = 12;

export const TEMPLATES: Omit<Agent, 'id' | 'created'>[] = [
  { name: 'Research scout', job: 'Find what is known about a topic, separate facts from guesses and list open questions.', face: '🦉', tier: 'complex', style: 'bullets', tone: 'plain', length: 'medium', limit: 20 },
  { name: 'Inbox writer', job: 'Turn rough notes into a clear, polite message ready to send.', face: '🦊', tier: 'quick', style: 'email', tone: 'friendly', length: 'short', limit: 30 },
  { name: 'Code explainer', job: 'Explain what a piece of code does, step by step, and point out risky parts.', face: '🤖', tier: 'default', style: 'bullets', tone: 'plain', length: 'medium', limit: 20 },
  { name: 'Compare tool', job: 'Compare the options given in the task side by side and recommend one with reasons.', face: '🐙', tier: 'default', style: 'table', tone: 'formal', length: 'medium', limit: 20 },
  { name: 'Idea sprout', job: 'Generate ten fresh, concrete ideas for the task, then pick the best three.', face: '🌱', tier: 'quick', style: 'bullets', tone: 'friendly', length: 'short', limit: 30 },
  { name: 'Meeting summarizer', job: 'Summarize meeting notes into decisions, action items with owners, and open questions.', face: '🐝', tier: 'default', style: 'brief', tone: 'formal', length: 'short', limit: 20 },
];

export const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12);

export function systemPrompt(a: Pick<Agent, 'name' | 'job' | 'style' | 'tone' | 'length'>) {
  return [
    `You are "${clean(a.name, 60)}", a focused AI agent.`,
    `Your job: ${clean(a.job, 600)}`,
    `Answer format: ${STYLES[a.style] || STYLES.brief}. Tone: ${TONES[a.tone] || TONES.plain}. Keep it under about ${WORDS[a.length] || 300} words.`,
    'Do only your job. If the task is outside it, say so in one line and suggest what to ask instead.',
  ].join('\n');
}

// ---------- daily limit, counted in this browser ----------
const runKey = (k: string) => `hub-runs:${k}:${today()}`;
export const runsToday = (k: string) => { try { return Number(localStorage.getItem(runKey(k)) || 0); } catch { return 0; } };
const countRun = (k: string) => { try { localStorage.setItem(runKey(k), String(runsToday(k) + 1)); } catch { /* */ } };

/** Runs an agent on a task. `origin` names a published agent ({creator uid, agent id}) so the run earns its creator a point. */
export async function runAgent(
  a: Pick<Agent, 'name' | 'job' | 'style' | 'tone' | 'length' | 'tier' | 'limit'>,
  task: string,
  opts: { key: string; origin?: { c: string; aid: string }; onText?: (t: string) => void; signal?: AbortSignal },
) {
  const limit = a.limit > 0 ? a.limit : 50;
  if (runsToday(opts.key) >= limit) throw new Error(`This agent reached its daily limit of ${limit} runs. It resets at midnight UTC.`);
  const messages: Msg[] = [{ role: 'system', content: systemPrompt(a) }, { role: 'user', content: task }];
  const res = await sample(messages, { tier: a.tier, onText: opts.onText, signal: opts.signal, maxTokens: Math.round((WORDS[a.length] || 300) * 2.2) + 200 });
  countRun(opts.key);
  if (opts.origin) logRun(opts.origin.c, opts.origin.aid).catch(() => {});
  return res;
}

async function logRun(c: string, aid: string) {
  const net = getNet(); const me = net.who();
  if (!me) return;
  const path = `runs/${me.uid}`;
  const doc = (await net.getDoc(path)) || {};
  const log = (Array.isArray(doc.log) ? (doc.log as string[]) : []).filter((k) => typeof k === 'string');
  const entry = `${c}|${aid}|${today()}`;
  if (log.includes(entry)) return;
  // keep the last 500 entries: enough for months of points
  await net.setDoc(path, { log: [...log, entry].slice(-500) });
}

// ---------- hooks ----------
export function useWho(): [Who, boolean] {
  const [who, setWho] = useState<Who>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => getNet().onAuth((w) => { setWho(w); setReady(true); }), []);
  return [who, ready];
}

export function useCol(col: string | null) {
  // results are kept with the collection they belong to, so switching collections never shows stale rows
  const [st, setSt] = useState<{ col: string; docs: Map<string, Doc> | null; error: string | null } | null>(null);
  useEffect(() => {
    if (!col) return;
    return getNet().watchCol(col, (d) => setSt({ col, docs: d, error: null }), (e) => setSt({ col, docs: null, error: e.message }));
  }, [col]);
  const mine = st && st.col === col ? st : null;
  return { docs: mine?.docs ?? null, error: mine?.error ?? null };
}

export type Published = Pick<Agent, 'name' | 'job' | 'face' | 'tier' | 'style' | 'tone' | 'length'> & { c: string; aid: string; handle: string; grove: string; at: number };

/** Everything the network pages need: creators, runs and groves, live, plus points. */
export function useNetwork() {
  const creators = useCol('creators'), runs = useCol('runs'), groves = useCol('groves');
  const loaded = !!creators.docs && !!runs.docs && !!groves.docs;
  const error = creators.error || runs.error || groves.error;
  return useMemo(() => {
    const C = creators.docs || new Map(), R = runs.docs || new Map(), G = groves.docs || new Map();
    const agents: Published[] = [];
    C.forEach((cd, c) => {
      const handle = clean(cd.handle, 24);
      if (!handle || !cd.agents || typeof cd.agents !== 'object') return;
      Object.entries(cd.agents as Record<string, Doc>).slice(0, MAX_PUBLISHED).forEach(([aid, a]) => {
        if (!a || typeof a !== 'object' || !clean(a.name)) return;
        agents.push({
          c, aid, handle, grove: clean(cd.grove, 64),
          name: clean(a.name, 60), job: clean(a.job, 600), face: FACES.includes(String(a.face)) ? String(a.face) : FACES[0],
          tier: (['quick', 'default', 'complex'].includes(String(a.tier)) ? a.tier : 'default') as Tier,
          style: (String(a.style) in STYLES ? a.style : 'brief') as Agent['style'],
          tone: (String(a.tone) in TONES ? a.tone : 'plain') as Agent['tone'],
          length: (String(a.length) in WORDS ? a.length : 'medium') as Agent['length'],
          at: Number(a.at) || 0,
        });
      });
    });
    // points: one per (other person, agent, UTC day), from every runner's own run log
    const byCreator = new Map<string, number>(), byAgent = new Map<string, number>();
    R.forEach((doc, runner) => {
      const seen = new Set<string>();
      (Array.isArray(doc.log) ? doc.log : []).forEach((k: unknown) => {
        if (typeof k !== 'string' || seen.has(k)) return; seen.add(k);
        const [c, aid, d] = k.split('|');
        if (!c || !aid || !/^\d{4}-\d\d-\d\d$/.test(d || '') || c === runner) return;
        const cd = C.get(c); if (!cd || !cd.agents || !(cd.agents as Doc)[aid]) return;
        byCreator.set(c, (byCreator.get(c) || 0) + 1);
        byAgent.set(`${c}|${aid}`, (byAgent.get(`${c}|${aid}`) || 0) + 1);
      });
    });
    const groveList = [...G].map(([founder, g]) => {
      const members = [...C].filter(([, cd]) => cd.grove === founder).map(([c, cd]) => ({ c, handle: clean(cd.handle, 24) }));
      return { founder, name: clean(g.name, 40), about: clean(g.about, 160), members, points: members.reduce((s, m) => s + (byCreator.get(m.c) || 0), 0) };
    }).filter((g) => g.name);
    return { loaded, error, creators: C, agents, byCreator, byAgent, groves: groveList };
  }, [creators.docs, runs.docs, groves.docs, loaded, error]);
}

// ---------- my saved agents: on the account when signed in, otherwise in this browser ----------
const LOCAL_AGENTS = 'hub-my-agents';
export function useMyAgents(who: Who) {
  const remote = who ? `data/users/${who.uid}/agents` : null;
  const { docs } = useCol(remote);
  const [local, setLocal] = useState<Agent[]>([]);
  useEffect(() => {
    const read = () => { try { setLocal(JSON.parse(localStorage.getItem(LOCAL_AGENTS) || '[]')); } catch { setLocal([]); } };
    read();
    const on = (e: StorageEvent) => { if (e.key === LOCAL_AGENTS) read(); };
    addEventListener('storage', on);
    return () => removeEventListener('storage', on);
  }, []);
  const agents: Agent[] = remote
    ? [...(docs || new Map()).values()].map((d) => d as unknown as Agent).sort((a, b) => b.created - a.created)
    : local;
  const save = async (a: Agent) => {
    if (remote) return getNet().setDoc(`${remote}/${a.id}`, a as unknown as Doc);
    const next = [a, ...local.filter((x) => x.id !== a.id)].slice(0, 100);
    localStorage.setItem(LOCAL_AGENTS, JSON.stringify(next)); setLocal(next);
  };
  const remove = async (id: string) => {
    if (remote) return getNet().deleteDoc(`${remote}/${id}`);
    const next = local.filter((x) => x.id !== id);
    localStorage.setItem(LOCAL_AGENTS, JSON.stringify(next)); setLocal(next);
  };
  return { agents, save, remove, loading: !!remote && !docs };
}
