'use client';
// The hub's sub-navigation, plus live status: people online, the OpenRouter connection and the wallet sign-in.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { HUB_NAV } from '@/lib/brand';
import { getNet, shortAddr, type Peer } from '@/lib/net';
import { finishConnect, useAI } from '@/lib/ai';
import { useWho } from '@/lib/hub';
import { toast } from '@/components/hub/toast';
import { AIDialogButton } from '@/components/hub/ai-dialog';

const ADJ = ['mossy', 'misty', 'amber', 'quiet', 'sunny', 'velvet', 'lucky', 'tiny', 'brave', 'golden', 'silver', 'wild'];
const NOUN = ['otter', 'heron', 'lynx', 'koi', 'wren', 'moth', 'fox', 'orca', 'finch', 'yak', 'newt', 'ibis'];
const visitorName = () => {
  try {
    let n = sessionStorage.getItem('hub-visitor');
    if (!n) { n = `${ADJ[(Math.random() * ADJ.length) | 0]}-${NOUN[(Math.random() * NOUN.length) | 0]}-${10 + ((Math.random() * 90) | 0)}`; sessionStorage.setItem('hub-visitor', n); }
    return n;
  } catch { return 'a-visitor'; }
};

// one presence connection per tab, shared by every component that shows who is online
let peersNow: Peer[] = [];
const peerSubs = new Set<() => void>();
let presence: { page: string; stop: () => void } | null = null;
function trackPage(page: string) {
  if (presence?.page === page) return;
  presence?.stop();
  presence = { page, stop: getNet().presence({ name: visitorName(), page }, (p) => { peersNow = p; peerSubs.forEach((f) => f()); }) };
}

/** Joins presence for the current page. Call once, in the hub bar. */
function usePresence() {
  const pathname = usePathname();
  useEffect(() => { trackPage(pathname); }, [pathname]);
}

const NO_PEERS: Peer[] = [];
const subscribePeers = (f: () => void) => { peerSubs.add(f); return () => { peerSubs.delete(f); }; };
export function usePeers() {
  return useSyncExternalStore(subscribePeers, () => peersNow, () => NO_PEERS);
}

export function SignInButton({ className = 'hub-btn sm' }: { className?: string }) {
  const [who] = useWho();
  const [busy, setBusy] = useState(false);
  if (who) {
    return (
      <button type="button" className={className} onClick={() => getNet().signOut()} title="Sign out">
        {who.address ? shortAddr(who.address) : who.uid.slice(0, 14)} · Sign out
      </button>
    );
  }
  return (
    <button
      type="button" className={className} disabled={busy}
      onClick={async () => {
        setBusy(true);
        try { await getNet().signIn(); toast('Signed in.'); } catch (e) { toast((e as Error).message); } finally { setBusy(false); }
      }}
    >
      {busy ? 'Check your wallet…' : 'Sign in with wallet'}
    </button>
  );
}

export function HubBar() {
  const pathname = usePathname();
  usePresence();
  const peers = usePeers();
  const ai = useAI();
  useEffect(() => { finishConnect().then((m) => m && toast(m)); }, []);
  const n = Math.max(1, peers.length);
  return (
    <div className="hub-bar">
      <nav className="hub-nav" aria-label="Hub">
        {HUB_NAV.map((l) => (
          <a key={l.href} href={l.href} aria-current={pathname === l.href ? 'page' : undefined}>{l.label}</a>
        ))}
      </nav>
      <div className="hub-status">
        <span className="hub-pill" title="People with the hub open right now">
          <span className="hub-dot on" /> {n} online
        </span>
        <AIDialogButton>
          <span className="hub-dot" style={{ background: ai.key ? 'var(--hub-good)' : undefined }} /> {ai.key ? `AI · ${ai.mode === 'free' ? 'free model' : 'Claude'}` : 'Connect AI'}
        </AIDialogButton>
        <SignInButton />
      </div>
    </div>
  );
}
