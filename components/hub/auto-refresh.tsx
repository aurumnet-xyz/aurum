'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Re-fetches the server-rendered page every `sec` seconds while the tab is visible, so live numbers stay live.
export function AutoRefresh({ sec }: { sec: number }) {
  const router = useRouter();
  useEffect(() => {
    const tick = () => { if (document.visibilityState === 'visible') router.refresh(); };
    const id = setInterval(tick, sec * 1000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [router, sec]);
  return null;
}
