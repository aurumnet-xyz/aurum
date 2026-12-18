'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import * as fx from './effects';
import * as ix from './interactions';
import { Overlays } from '@/components/overlays/overlays';

/* ============================================================
 * SiteFX — mounts smooth scroll, canvas effects and interaction
 * bindings for the current route; re-runs on navigation.
 * ============================================================ */
export function SiteFX() {
  const pathname = usePathname();

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.dataset.motion = 'reduce';
    const lenis = new Lenis({ autoRaf: true, anchors: true, allowNestedScroll: true, prevent: (n) => !!n.closest?.('[data-lenis-prevent], [blossom-carousel]') });
    return () => lenis.destroy();
  }, []);

  useEffect(() => {
    // Hash navigation after client transitions
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    const cleanups = [
      fx.mountGlyphRows(), fx.mountSeams(), fx.mountAsciiImages(), fx.mountHero(), fx.mountFooterVortex(),
      fx.mountEstimate(), fx.mountMinimap(), fx.mountReadingProgress(),
      ix.mountAccordions(), ix.mountPricing(), ix.mountCarousels(), ix.mountForms(), ix.mountReveals(), ix.mountOverlayTriggers(),
    ];
    return () => cleanups.forEach((c) => c());
  }, [pathname]);

  return <Overlays />;
}
