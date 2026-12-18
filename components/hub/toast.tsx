'use client';
// A tiny toast: toast('Saved') from anywhere; <Toaster /> renders it once in the hub layout.
import { useEffect, useState } from 'react';

const subs = new Set<(m: string) => void>();
export const toast = (m: string) => subs.forEach((f) => f(m));

export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = (m: string) => { setMsg(m); clearTimeout(t); t = setTimeout(() => setMsg(null), 4200); };
    subs.add(on);
    return () => { subs.delete(on); clearTimeout(t); };
  }, []);
  return (
    <div role="status" aria-live="polite" style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 50, pointerEvents: 'none' }}>
      {msg && (
        <div style={{ background: '#2A2418', color: '#FBF8F1', border: '1px solid rgba(212,175,55,.45)', borderRadius: 10, padding: '10px 16px', fontSize: 14, boxShadow: '0 10px 30px rgba(0,0,0,.5)', maxWidth: 'min(520px, calc(100vw - 32px))' }}>
          {msg}
        </div>
      )}
    </div>
  );
}
