import { connection, type NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import { bus, colOf } from '@/lib/net-db';

// Server-sent events: every change to a public document, and who has the hub open right now.
// Each open tab holds one stream; closing the tab ends it and drops that tab from "online".
type Peer = { key: string; name: string; page: string; at: number };
type G = { __aurumPeers?: Map<string, Peer> };
const peers: Map<string, Peer> = ((globalThis as G).__aurumPeers ||= new Map());
const PUBLIC = new Set(['creators', 'runs', 'groves']);
const MAX_PEERS = 2000;

const clip = (v: string | null, n: number) => (v || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

export async function GET(req: NextRequest) {
  await connection();
  if (peers.size >= MAX_PEERS) return new Response('busy', { status: 503 });
  const key = randomUUID();
  const enc = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(ctl) {
      const send = (event: string, data: unknown) => {
        try { ctl.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)); } catch { stop(); }
      };
      const onChange = (c: { path: string; data: unknown }) => { if (PUBLIC.has(colOf(c.path))) send('change', c); };
      const onPresence = () => send('presence', [...peers.values()]);
      peers.set(key, { key, name: clip(req.nextUrl.searchParams.get('name'), 40) || 'someone', page: clip(req.nextUrl.searchParams.get('page'), 80), at: Date.now() });
      bus.on('change', onChange);
      bus.on('presence', onPresence);
      send('hello', { key });
      bus.emit('presence');
      const beat = setInterval(() => { try { ctl.enqueue(enc.encode(': ping\n\n')); } catch { stop(); } }, 25_000);
      let done = false;
      stop = () => {
        if (done) return; done = true;
        clearInterval(beat);
        bus.off('change', onChange);
        bus.off('presence', onPresence);
        peers.delete(key);
        bus.emit('presence');
        try { ctl.close(); } catch { /* already closed */ }
      };
      req.signal.addEventListener('abort', stop);
    },
    cancel() { stop(); },
  });
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
      Connection: 'keep-alive',
    },
  });
}
