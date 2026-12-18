'use client';
import { useEffect, useState } from 'react';

// CA and X in the navbar. Both are set from /admin and read from /api/site, so they change without a redeploy.
type Links = { ca: string; x: string };
let cache: Links | null = null;

function useSiteLinks() {
  const [l, setL] = useState<Links | null>(cache);
  useEffect(() => {
    let live = true;
    fetch('/api/site').then((r) => (r.ok ? r.json() : null)).then((j: Links | null) => {
      if (j && live) { cache = j; setL(j); }
    }).catch(() => {});
    return () => { live = false; };
  }, []);
  return l;
}

const short = (a: string) => (a.length > 14 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
    </svg>
  );
}

export function NavCa({ className = '', size = 'sm' }: { className?: string; size?: 'sm' | 'lg' }) {
  const l = useSiteLinks();
  const [copied, setCopied] = useState(false);
  const ca = l?.ca || '';
  const copy = async () => {
    if (!ca) return;
    try { await navigator.clipboard.writeText(ca); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch {}
  };
  return (
    <button
      type="button"
      onClick={copy}
      disabled={!ca}
      title={ca ? `${ca} (click to copy)` : 'Contract address coming soon'}
      aria-label={ca ? `Copy contract address ${ca}` : 'Contract address coming soon'}
      className={`rounded-2 flex ${size === 'lg' ? 'h-40 px-14 gap-8' : 'h-30 px-10 gap-6'} items-center whitespace-nowrap ring-1 ring-[#d4af37]/40 text-[#d4af37] transition-colors enabled:hover:bg-[#d4af37]/10 enabled:cursor-pointer disabled:cursor-default ${className}`}
    >
      <span className="text-white/55">CA</span>
      <span className="normal-case">{copied ? 'Copied' : ca ? short(ca) : 'Soon'}</span>
    </button>
  );
}

export function NavX({ className = '', size = 'sm' }: { className?: string; size?: 'sm' | 'lg' }) {
  const l = useSiteLinks();
  if (!l?.x) {
    // not set yet in /admin: keep the icon visible, dimmed, like "CA Soon"
    return (
      <span
        role="img"
        aria-label="X account coming soon"
        title="X account coming soon"
        className={`rounded-2 grid ${size === 'lg' ? 'size-40' : 'size-30'} place-items-center text-white/50 ${className}`}
      >
        <XIcon className={size === 'lg' ? 'size-16' : 'size-14'} />
      </span>
    );
  }
  return (
    <a
      href={l.x}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Aurum on X"
      title={`@${l.x.replace(/^https:\/\/x\.com\//, '')} on X`}
      className={`rounded-2 grid ${size === 'lg' ? 'size-40' : 'size-30'} place-items-center text-white/70 transition-colors hover:bg-white/8 hover:text-white ${className}`}
    >
      <XIcon className={size === 'lg' ? 'size-16' : 'size-14'} />
    </a>
  );
}
