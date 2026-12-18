'use client';
// The network: published agents, runs, Groves, saved agents and who is online.
//
// Everything lives in this site's own database on its server (lib/net-db.ts, a SQLite file), reached
// through /api/net. People sign in with their wallet (Sign-In with Ethereum, checked by this server),
// changes arrive live over one server-sent event stream, and the same stream counts who is online.
//
// Documents are small JSON objects addressed by path:
//   creators/<uid>                 handle, bio, grove and published agents (public)
//   runs/<uid>                     the agents a person ran, one entry per agent per day (public)
//   groves/<uid>                   a Grove its founder started (public)
//   data/users/<uid>/agents/<id>   an agent saved to a person's account (only that person)
// <uid> is the lowercase wallet address. Adapted from the MIT-licensed Sporelink website
// (github.com/usesporelink/Sporelink, src/net/sb.mjs).
import { createSiweMessage } from 'viem/siwe';
import { getAddress } from 'viem';
import { BRAND } from '@/lib/brand';

export type Doc = Record<string, unknown>;
export type Who = { uid: string; address: string | null } | null;
export type Peer = { key: string; isMe: boolean; name: string; page: string; at: number };

export const NET_MODE = 'server' as const;

const colOf = (path: string) => path.replace(/\/[^/]+$/, '');
const idOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);

export class NetError extends Error {}

type EthProvider = { request: (a: { method: string; params?: unknown[] }) => Promise<unknown> };
export const ethereum = (): EthProvider | null =>
  typeof window !== 'undefined' && (window as unknown as { ethereum?: EthProvider }).ethereum ? (window as unknown as { ethereum: EthProvider }).ethereum : null;

// ---------------------------------------------------------------------------------------------
interface Net {
  mode: 'server';
  who(): Who;
  onAuth(cb: (w: Who) => void): () => void;
  signIn(): Promise<Who>;
  signOut(): Promise<void>;
  watchCol(col: string, cb: (docs: Map<string, Doc>) => void, err?: (e: Error) => void): () => void;
  getDoc(path: string): Promise<Doc | undefined>;
  setDoc(path: string, data: Doc): Promise<void>;
  deleteDoc(path: string): Promise<void>;
  presence(me: { name: string; page: string }, cb: (peers: Peer[]) => void): () => void;
}

// ---------- shared: column watchers with an in-memory copy ----------
function makeCols(fetchCol: (col: string) => Promise<Map<string, Doc>>) {
  const cols = new Map<string, { rows: Map<string, Doc>; subs: Set<(d: Map<string, Doc>) => void>; loaded: boolean }>();
  const emit = (col: string) => { const w = cols.get(col); if (w?.loaded) w.subs.forEach((f) => f(new Map(w.rows))); };
  const refresh = (col: string, err?: (e: Error) => void) => fetchCol(col).then((rows) => {
    const w = cols.get(col); if (!w) return; w.rows = rows; w.loaded = true; emit(col);
  }, (e) => err?.(e));
  return {
    watch(col: string, cb: (d: Map<string, Doc>) => void, err?: (e: Error) => void) {
      let w = cols.get(col);
      if (!w) { w = { rows: new Map(), subs: new Set(), loaded: false }; cols.set(col, w); w.subs.add(cb); refresh(col, err); }
      else { w.subs.add(cb); if (w.loaded) cb(new Map(w.rows)); }
      return () => { w!.subs.delete(cb); };
    },
    local(path: string, data: Doc | undefined) {
      const col = colOf(path), w = cols.get(col);
      if (!w?.loaded) return;
      if (data === undefined) w.rows.delete(idOf(path)); else w.rows.set(idOf(path), data);
      emit(col);
    },
    refreshAll() { cols.forEach((_, c) => refresh(c)); },
  };
}

// ---------- this site's server ----------
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } });
  } catch { throw new NetError('The network could not be reached. Check your connection and try again.'); }
  const body = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw new NetError(body.error || (r.status >= 500 ? 'The server had a problem. Please try again.' : 'Could not save. Please try again.'));
  return body;
}

function serverNet(): Net {
  let who: Who = null;
  const authSubs = new Set<(w: Who) => void>();
  const setWho = (w: Who) => { who = w; authSubs.forEach((f) => f(who)); };
  const toWho = (b: { uid: string | null }) => (b.uid ? { uid: b.uid, address: getAddress(b.uid) } : null);
  api<{ uid: string | null }>('/api/net/session').then((b) => setWho(toWho(b)), () => {});

  const fetchCol = async (col: string) => {
    const b = await api<{ docs: Record<string, Doc> }>(`/api/net/col?col=${encodeURIComponent(col)}`);
    return new Map(Object.entries(b.docs));
  };
  const cols = makeCols(fetchCol);

  // one live stream per tab: document changes plus who is online
  let es: EventSource | null = null, connected = false, myKey = '', peers: Omit<Peer, 'isMe'>[] = [];
  const peerSubs = new Set<(p: Peer[]) => void>();
  let me = { name: 'someone', page: '' };
  const emitPeers = () => { const list = peers.map((p) => ({ ...p, isMe: p.key === myKey })); peerSubs.forEach((f) => f(list)); };
  const open = () => {
    es?.close();
    es = new EventSource(`/api/net/live?name=${encodeURIComponent(me.name)}&page=${encodeURIComponent(me.page)}`);
    // a reconnect may have missed changes, so collections reload then (not on the very first connect)
    es.addEventListener('hello', (e) => { myKey = JSON.parse((e as MessageEvent).data).key; if (connected) cols.refreshAll(); connected = true; });
    es.addEventListener('change', (e) => { const c = JSON.parse((e as MessageEvent).data) as { path: string; data?: Doc }; cols.local(c.path, c.data ?? undefined); });
    es.addEventListener('presence', (e) => { peers = JSON.parse((e as MessageEvent).data); emitPeers(); });
  };

  return {
    mode: 'server',
    who: () => who,
    onAuth(cb) { authSubs.add(cb); cb(who); return () => { authSubs.delete(cb); }; },
    async signIn() {
      const eth = ethereum();
      if (!eth) throw new NetError('No wallet found in this browser. Install a wallet such as MetaMask or Rabby, then try again.');
      let address: string, chainId: number;
      try {
        address = getAddress(((await eth.request({ method: 'eth_requestAccounts' })) as string[])[0]);
        chainId = Number(await eth.request({ method: 'eth_chainId' })) || 1;
      } catch { throw new NetError('The wallet did not connect.'); }
      const { nonce } = await api<{ nonce: string }>('/api/net/nonce');
      const message = createSiweMessage({
        domain: location.host, address: address as `0x${string}`, uri: location.origin, version: '1', chainId, nonce,
        statement: `Sign in to ${BRAND.appTitle}. This is a free message: it sends no transaction and costs nothing.`,
        issuedAt: new Date(),
      });
      let signature: string;
      try { signature = (await eth.request({ method: 'personal_sign', params: [message, address] })) as string; }
      catch { throw new NetError('The signature was cancelled in your wallet.'); }
      const b = await api<{ uid: string | null }>('/api/net/session', { method: 'POST', body: JSON.stringify({ message, signature }) });
      setWho(toWho(b));
      if (es) open();
      return who;
    },
    async signOut() { await api('/api/net/session', { method: 'DELETE' }).catch(() => {}); setWho(null); },
    watchCol(col, cb, err) { if (!es) open(); return cols.watch(col, cb, err); },
    async getDoc(path) {
      const b = await api<{ data: Doc | null }>(`/api/net/doc?path=${encodeURIComponent(path)}`);
      return b.data ?? undefined;
    },
    async setDoc(path, data) {
      const value = JSON.parse(JSON.stringify(data));
      const b = await api<{ data: Doc }>(`/api/net/doc?path=${encodeURIComponent(path)}`, { method: 'PUT', body: JSON.stringify({ data: value }) });
      cols.local(path, b.data);
    },
    async deleteDoc(path) {
      await api(`/api/net/doc?path=${encodeURIComponent(path)}`, { method: 'DELETE' });
      cols.local(path, undefined);
    },
    presence(m, cb) {
      const changed = m.name !== me.name || m.page !== me.page;
      me = m;
      peerSubs.add(cb);
      if (!es || changed) open(); else emitPeers();
      return () => { peerSubs.delete(cb); };
    },
  };
}

let net: Net | null = null;
export function getNet(): Net {
  if (typeof window === 'undefined') throw new Error('getNet() runs in the browser only');
  return (net ||= serverNet());
}

export const today = () => new Date().toISOString().slice(0, 10);
export const shortAddr = (a: string | null | undefined) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : '');
export const clean = (v: unknown, n = 200) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯]/g, ' ').trim().slice(0, n);
