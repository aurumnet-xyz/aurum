'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import ReadmePanel from './readme-panel';

/* ============================================================
 * Overlays — README side panel.
 * Triggered by `site:overlay` events from the interaction layer.
 * ============================================================ */
const EASE = [0.23, 1, 0.32, 1] as const;

function useEscape(active: boolean, close: () => void) {
  useEffect(() => {
    if (!active) return;
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', fn);
    const html = document.documentElement;
    html.classList.add('lenis-stopped');
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', fn); html.classList.remove('lenis-stopped'); document.body.style.overflow = prev; };
  }, [active, close]);
}

/* ---------------- README side panel ---------------- */
function Readme({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEscape(true, onClose);
  useEffect(() => {
    const root = ref.current!;
    const buttons = [...root.querySelectorAll<HTMLButtonElement>('nav[aria-label="Sections"] button')];
    const scroller = root.querySelector<HTMLElement>('.overflow-y-auto');
    const ids = ['what-this-is', 'how-it-works', 'what-it-is-not', 'source-code'];
    const fns = buttons.map((b, i) => {
      const fn = () => { const t = root.querySelector<HTMLElement>('#' + ids[i]); if (t && scroller) scroller.scrollTo({ top: t.offsetTop - scroller.offsetTop, behavior: 'smooth' }); };
      b.addEventListener('click', fn);
      return () => b.removeEventListener('click', fn);
    });
    const close = [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => /close/i.test(b.textContent || ''));
    close?.addEventListener('click', onClose);
    const spy = () => {
      if (!scroller) return;
      let cur = 0;
      ids.forEach((id, i) => { const t = root.querySelector<HTMLElement>('#' + id); if (t && t.getBoundingClientRect().top < window.innerHeight * 0.4) cur = i; });
      buttons.forEach((b, i) => { b.classList.toggle('text-black', i === cur); b.classList.toggle('text-dark-grey', i !== cur); });
    };
    scroller?.addEventListener('scroll', spy, { passive: true });
    scroller?.setAttribute('data-lenis-prevent', '');
    spy();
    return () => { fns.forEach((f) => f()); close?.removeEventListener('click', onClose); scroller?.removeEventListener('scroll', spy); };
  }, [onClose]);
  return (
    <div className="pointer-events-none fixed inset-0 isolate z-5 flex justify-end">
      <motion.div role="presentation" aria-hidden="true" className="pointer-events-auto absolute inset-0 cursor-pointer bg-black/60" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} />
      <motion.div ref={ref} className="pointer-events-auto relative flex h-full w-full lg:max-w-960" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.6, ease: EASE }}>
        <ReadmePanel />
      </motion.div>
    </div>
  );
}

const noopSubscribe = () => () => {};

export function Overlays() {
  const [overlay, setOverlay] = useState<null | 'readme'>(null);
  // false while rendering on the server, true in the browser: the portal needs document.body
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const close = useCallback(() => setOverlay(null), []);

  useEffect(() => {
    const fn = (e: Event) => { const d = (e as CustomEvent).detail; if (d === 'readme') setOverlay(d); };
    window.addEventListener('site:overlay', fn);
    return () => window.removeEventListener('site:overlay', fn);
  }, []);

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>{overlay === 'readme' && <Readme key="readme" onClose={close} />}</AnimatePresence>,
    document.body,
  );
}
