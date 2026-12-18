'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { AurumMark as Logo } from '@/components/brand/logo';
import { Odometer } from '@/components/ui/odometer';
import { NavCa, NavGitHub, NavNpm, NavX } from '@/components/site/nav-extras';

/* ============================================================
 * Header — floating checkerboard nav with marquee promo strip.
 * Desktop: inline links with an active pill that follows the
 * section in view. Mobile: collapsible "Menu".
 * ============================================================ */
const NAV = [
  { label: 'Features', href: '/#features', id: 'features', glyphs: 'F2DVWF|e5E9De|a06SPa|t525Rt|u1PDRu|rQIXVr|ePAFFe|sMC1Bs' },
  { label: 'The code', href: '/#the-repo', id: 'the-repo', glyphs: undefined },
  { label: 'Inside', href: '/#showcase', id: 'showcase', glyphs: undefined },
  { label: 'Pricing', href: '/#pricing', id: 'pricing', glyphs: 'PJ9YUP|rMT1Fr|iBRQHi|cYV4Rc|i6UBTi|nP2QYn|gUH8Zg', dot: true },
  { label: 'FAQ', href: '/#faq', id: 'faq', glyphs: 'F2DVWF|AKYM9A|QUFGFQ' },
  { label: 'Blog', href: '/blog', id: 'blog', glyphs: 'BNW4OB|lFH2Ql|o2VBHo|gCSKRg' },
  { label: 'Hub', href: '/hub', id: 'hub', glyphs: 'H4QZ8H|u7KP2u|bX3MWb' },
];

const PROMO = 'Free to use: bring your own OpenRouter account, free models included, no subscription';

function PulseDot({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className={className}>
      <span className="animate-status-ping absolute motion-reduce:hidden bg-accent inline-flex rounded-full size-6" />
      <span className="relative bg-accent inline-flex rounded-full size-6" />
    </span>
  );
}

function Marquee({ className = '', big = false }: { className?: string; big?: boolean }) {
  const item = (hidden?: boolean) => (
    <div data-marqy-content="" style={{ animationDuration: '13.0203s' }}>
      <div data-marqy-item="" aria-hidden={hidden || undefined}>
        <div className="flex gap-[1em] w-auto flex-row items-center gap-y-0 px-[1em] whitespace-nowrap">
          <div className="empty:h-lh" data-text="true">{PROMO}</div>
        </div>
      </div>
    </div>
  );
  return (
    <div className={`rounded-2 bg-ghost-grey relative ${big ? 'h-26 text-caption-10' : 'text-ui h-18'} overflow-hidden font-mono text-black uppercase ${className}`}>
      <div className="size-full absolute inset-0 flex items-center">
        <div data-marqy="" data-direction="left" data-pause-on-hover="" className="motion-safe:animate-fade-in w-full">
          <div data-marqy-inner="">
            {item()}
            {item(true)}
          </div>
        </div>
      </div>
    </div>
  );
}

function useActiveSection(pathname: string) {
  const pageId = (p: string) => (p.startsWith('/blog') ? 'blog' : p.startsWith('/hub') ? 'hub' : null);
  // on the home page the active item follows the scroll; elsewhere it comes from the path
  const [scrolled, setScrolled] = useState<string | null>(null);
  useEffect(() => {
    if (pathname !== '/') return;
    const ids = NAV.filter((n) => n.id !== 'blog' && n.id !== 'hub').map((n) => n.id);
    const onScroll = () => {
      let cur: string | null = null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) cur = id;
      }
      setScrolled(cur);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);
  return pathname === '/' ? scrolled : pageId(pathname);
}

export default function Header() {
  const pathname = usePathname();
  const active = useActiveSection(pathname);
  // the mobile menu remembers the page it was opened on, so it closes by itself after navigating
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (next: boolean | ((o: boolean) => boolean)) =>
    setOpenOn((cur) => ((typeof next === 'function' ? next(cur === pathname) : next) ? pathname : null));

  return (
    <header data-site-chrome="true" className="pointer-events-none fixed inset-x-0 top-0 z-4 flex justify-start p-8 lg:justify-center lg:p-16">
      <nav aria-label="Primary">
        <div
          className="rounded-8 ring-black-deep p-6 shadow-lg ring transition-colors duration-300 lg:p-8 bg-black-deep pointer-events-auto"
          style={{ backgroundImage: 'repeating-conic-gradient(rgba(255,255,255,0.22) 0% 25%, transparent 0% 50%)', backgroundSize: '4px 4px' }}
        >
          {/* ---------- Desktop ---------- */}
          <div className="rounded-4 hidden flex-col gap-4 overflow-hidden bg-black p-6 ring-1 ring-white/10 lg:flex">
            <ul className="text-caption-20 relative flex items-center font-mono uppercase">
              <li className="mr-4">
                <Link aria-label="Home" className="flex aspect-square h-full items-center text-white" href="/">
                  <Logo tone="light" className="shrink-0 size-40" />
                </Link>
              </li>
              {NAV.map((n) => {
                const isActive = active === n.id;
                return (
                  <li key={n.id} className="relative shrink-0">
                    {isActive && (
                      <motion.span
                        layoutId="nav-pill"
                        aria-hidden="true"
                        className="rounded-2 pointer-events-none absolute inset-0 bg-white/8 ring-1 ring-white/15"
                        transition={{ type: 'spring', bounce: 0.15, duration: 0.5 }}
                      />
                    )}
                    <a
                      aria-current={isActive || undefined}
                      className={`relative z-1 flex h-40 items-center px-16 whitespace-nowrap transition-colors duration-300 [--odometer-progress:0] motion-safe:hover:[--odometer-progress:1] ${isActive ? 'text-white' : 'text-white/55 hover:text-white'}`}
                      href={n.href}
                    >
                      <Odometer text={n.label} glyphs={n.glyphs} />
                      {n.dot && <PulseDot className="flex size-6 absolute top-6 right-6" />}
                    </a>
                  </li>
                );
              })}
              <li className="ml-8 flex shrink-0 items-center gap-6 border-l border-white/10 pl-10">
                <NavCa size="lg" />
                <NavX size="lg" />
                <NavGitHub size="lg" />
                <NavNpm size="lg" />
              </li>
            </ul>
            <Marquee big />
          </div>

          {/* ---------- Mobile ---------- */}
          <div className="text-caption-10 relative font-mono uppercase lg:hidden">
            <div className="rounded-4 flex w-fit min-w-160 flex-col overflow-hidden bg-black p-4 ring-1 ring-white/10">
              <div className="flex items-center">
                <Link aria-label="Home" className="flex items-center text-white" href="/">
                  <Logo tone="light" className="shrink-0 size-24" />
                </Link>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-label={open ? 'Close menu' : 'Open menu'}
                  onClick={() => setOpen((o) => !o)}
                  className="group flex flex-1 items-center justify-between gap-24 pl-12 text-white"
                >
                  <span>Menu</span>
                  <span aria-hidden="true" className="rounded-2 relative grid size-24 shrink-0 place-items-center bg-white/10 transition-colors group-hover:bg-white/20">
                    <span className="h-px w-10 bg-current" />
                    <motion.span className="absolute h-10 w-px bg-current" animate={{ rotate: open ? 90 : 0 }} transition={{ duration: 0.3 }} />
                  </span>
                </button>
              </div>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
                    style={{ overflow: 'hidden' }}
                  >
                    <ul className="mt-4 flex flex-col border-t border-white/10 pt-4">
                      {NAV.map((n, i) => (
                        <motion.li key={n.id} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i }}>
                          <a
                            onClick={() => setOpen(false)}
                            className={`flex w-fit items-center gap-8 py-6 transition-colors duration-300 ${active === n.id ? 'text-white' : 'text-white/55 hover:text-white'}`}
                            href={n.href}
                          >
                            {n.label}
                            {n.dot && <PulseDot className="relative flex size-6" />}
                          </a>
                        </motion.li>
                      ))}
                    </ul>
                    <div className="mt-4 flex items-center gap-4 border-t border-white/10 pt-6 pb-2">
                      <NavCa />
                      <NavX />
                      <NavGitHub />
                      <NavNpm />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <Marquee className="mt-4" />
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
