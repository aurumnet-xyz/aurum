'use client';
// AI in the browser through the visitor's own OpenRouter account.
// They sign in at openrouter.ai and approve a key for this site (OAuth with PKCE, no secret involved).
// The key stays in this tab's sessionStorage, expires after a day and is capped at $5 unless they change that.
// Messages go from the browser to OpenRouter and nowhere else: this site has no AI server.
// Adapted from the MIT-licensed Sporelink website (github.com/usesporelink/Sporelink, static/js/ai.js).
import { useSyncExternalStore } from 'react';
import { BRAND } from '@/lib/brand';

const OR = 'https://openrouter.ai';
const K_KEY = 'hub-or-key', K_PKCE = 'hub-or-pkce', K_MODEL = 'hub-ai-model', K_FREE = 'hub-or-free';

export type Tier = 'quick' | 'default' | 'complex';
export const TIERS: Record<Tier, { id: string; label: string; human: string }> = {
  quick: { id: 'anthropic/claude-haiku-5.5', label: 'Claude Haiku 5.5', human: 'Fast' },
  default: { id: 'anthropic/claude-sonnet-5.5', label: 'Claude Sonnet 5.5', human: 'Balanced' },
  complex: { id: 'anthropic/claude-opus-5.5', label: 'Claude Opus 5.5', human: 'Deep' },
};
const FREE_PREF = ['z-ai/glm-5.3:free', 'google/gemma-4-31b-it:free', 'nvidia/nemotron-3-ultra-550b-a55b:free'];

type Free = { id: string; name: string };
type State = { key: string | null; mode: 'claude' | 'free'; free: Free | null };

const ss = {
  get<T>(k: string): T | null { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch { return null; } },
  set(k: string, v: unknown) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* storage off */ } },
};

let state: State = { key: null, mode: 'claude', free: null };
let loaded = false;
const subs = new Set<() => void>();
const emit = () => { state = { ...state }; subs.forEach((f) => f()); };
const load = () => {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  state = {
    key: ss.get<string>(K_KEY),
    mode: (localStorage.getItem(K_MODEL) as State['mode']) || 'claude',
    free: ss.get<Free>(K_FREE),
  };
};
const SERVER: State = { key: null, mode: 'claude', free: null };

export function useAI() {
  return useSyncExternalStore(
    (f) => { load(); subs.add(f); return () => subs.delete(f); },
    () => { load(); return state; },
    () => SERVER,
  );
}

const b64u = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rand = (n: number) => b64u(crypto.getRandomValues(new Uint8Array(n)));

export async function connect() {
  const verifier = rand(32), st = rand(16);
  const challenge = b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  ss.set(K_PKCE, { verifier, state: st, path: location.pathname + location.hash });
  const q = new URLSearchParams({
    callback_url: location.origin + location.pathname, code_challenge: challenge, code_challenge_method: 'S256',
    state: st, key_label: `${BRAND.appTitle} website`, limit: '5', expiration: '1-day',
  });
  location.assign(new URL(`/auth?${q}`, OR).href); // OpenRouter's sign-in page, outside this site
}

/** Finishes the OpenRouter sign-in when the page comes back with ?code=… . Returns a message for the user, or null. */
export async function finishConnect(): Promise<string | null> {
  load();
  const q = new URLSearchParams(location.search);
  const code = q.get('code'), st = q.get('state');
  if (!code) return null;
  const pk = ss.get<{ verifier: string; state: string; path: string }>(K_PKCE);
  ss.set(K_PKCE, null);
  q.delete('code'); q.delete('state');
  history.replaceState(null, '', location.pathname + (q.toString() ? `?${q}` : '') + location.hash);
  if (!pk || pk.state !== st) return 'That OpenRouter sign-in did not start here. Please connect again.';
  try {
    const r = await fetch(`${OR}/api/v1/auth/keys`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, code_verifier: pk.verifier, code_challenge_method: 'S256' }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.key) throw new Error((j.error && j.error.message) || `HTTP ${r.status}`);
    ss.set(K_KEY, j.key);
    state.key = j.key;
    // a brand-new account with no credit starts on the free model
    try {
      const k = await (await fetch(`${OR}/api/v1/key`, { headers: { Authorization: `Bearer ${j.key}` } })).json();
      if (k?.data?.is_free_tier && !localStorage.getItem(K_MODEL)) setMode('free');
    } catch { /* keep the current choice */ }
    emit();
    return 'OpenRouter connected. Chat and agents work on this site now.';
  } catch {
    return 'OpenRouter did not connect. Please try again.';
  }
}

export function disconnect() { load(); ss.set(K_KEY, null); state.key = null; emit(); }
export function setMode(m: State['mode']) { load(); try { localStorage.setItem(K_MODEL, m); } catch { /* */ } state.mode = m; emit(); }

let freeP: Promise<Free> | null = null;
export function pickFree(): Promise<Free> {
  load();
  if (state.free) return Promise.resolve(state.free);
  freeP ||= fetch(`${OR}/api/v1/models`).then((r) => r.json()).then((j: { data?: { id: string; name: string; created?: number }[] }) => {
    const all = (j.data || []).filter((m) => /:free$/.test(m.id) && !m.id.startsWith('~'));
    const m = FREE_PREF.map((id) => all.find((x) => x.id === id)).find(Boolean) || all.sort((a, b) => (b.created || 0) - (a.created || 0))[0];
    if (!m) throw new Error('none');
    const f = { id: m.id, name: m.name.replace(/\s*\(free\)\s*$/i, '').replace(/^[^:]{1,40}:\s*/, '') };
    ss.set(K_FREE, f); state.free = f; emit();
    return f;
  }).catch((e) => { freeP = null; throw e; });
  return freeP;
}

export const modelLabel = (s: State, tier: Tier = 'default') =>
  s.mode === 'free' ? `${s.free ? s.free.name : 'Free model'} (free) · OpenRouter` : `${TIERS[tier].label} · OpenRouter`;

export class AIError extends Error {
  code: string; text: string;
  constructor(code: string, message: string, text = '') { super(message); this.code = code; this.text = text; }
}

export type Msg = { role: 'system' | 'user' | 'assistant'; content: string };

/** Streams an answer from OpenRouter. onText gets the whole text so far. */
export async function sample(messages: Msg[], opts: { tier?: Tier; signal?: AbortSignal; onText?: (t: string) => void; maxTokens?: number } = {}) {
  load();
  const key = state.key;
  if (!key) throw new AIError('or_auth', 'Connect OpenRouter to get answers on this site.');
  let model: { id: string; label: string };
  if (state.mode === 'free') {
    const f = await pickFree().catch(() => { throw new AIError('or_model', 'No free model is available on OpenRouter right now. Choose Claude, or try again later.'); });
    model = { id: f.id, label: `${f.name} (free)` };
  } else {
    model = TIERS[opts.tier || 'default'];
  }
  let r: Response;
  try {
    r = await fetch(`${OR}/api/v1/chat/completions`, {
      method: 'POST', signal: opts.signal,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'HTTP-Referer': location.origin, 'X-Title': BRAND.appTitle },
      body: JSON.stringify({ model: model.id, messages, stream: true, max_tokens: opts.maxTokens || 1600 }),
    });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new AIError('or_net', 'Could not reach OpenRouter. Check your connection and try again.');
  }
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    const msg = (j.error && j.error.message) || '';
    if (r.status === 401) { disconnect(); throw new AIError('or_auth', 'Your OpenRouter key has expired or was revoked. Connect OpenRouter again.'); }
    if (r.status === 402) throw new AIError('or_credit', `Your OpenRouter account has no credit left for ${model.label}. Add credit at openrouter.ai, or switch to the free model.`);
    if (r.status === 429) throw new AIError('or_rate', `${model.label} is rate-limited right now. Wait a minute, or pick another model.`);
    if (r.status === 404 || r.status === 400) {
      if (state.mode === 'free') { state.free = null; freeP = null; ss.set(K_FREE, null); }
      throw new AIError('or_model', `OpenRouter could not use ${model.label}${msg ? `: ${msg}` : ''}. Try again or pick another model.`);
    }
    throw new AIError('or_other', `OpenRouter answered with an error${msg ? `: ${msg}` : ` (${r.status})`}. Please try again.`);
  }
  const reader = r.body!.getReader(), dec = new TextDecoder();
  let buf = '', text = '', finish: string | null = null;
  for (;;) {
    let chunk: ReadableStreamReadResult<Uint8Array>;
    try { chunk = await reader.read(); } catch (e) {
      if ((e as Error)?.name === 'AbortError') throw e;
      throw new AIError('or_net', 'The connection to OpenRouter dropped before the answer finished.', text);
    }
    if (chunk.done) break;
    buf += dec.decode(chunk.value, { stream: true });
    let i: number;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') continue;
      let c: { error?: { message?: string }; choices?: { delta?: { content?: string }; finish_reason?: string }[] };
      try { c = JSON.parse(data); } catch { continue; }
      if (c.error) throw new AIError('or_other', `The model stopped with an error: ${c.error.message || 'unknown'}.`, text);
      const ch = c.choices && c.choices[0];
      if (ch?.delta?.content) { text += ch.delta.content; opts.onText?.(text); }
      if (ch?.finish_reason) finish = ch.finish_reason;
    }
  }
  return { text, truncated: finish === 'length', label: model.label };
}
