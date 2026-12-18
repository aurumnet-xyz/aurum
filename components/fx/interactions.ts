/* ============================================================
 * Interaction layer for the server-rendered sections:
 * FAQ accordion, pricing toggle, carousel,
 * newsletter forms, overlay triggers, scroll reveals.
 * ============================================================ */
type Cleanup = () => void;
// the handler names the event type it expects (PointerEvent, SubmitEvent, …)
const on = <E extends Event = Event>(el: EventTarget, ev: string, fn: (e: E) => void, opts?: AddEventListenerOptions): Cleanup => {
  const h = fn as EventListener;
  el.addEventListener(ev, h, opts);
  return () => el.removeEventListener(ev, h, opts);
};
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';

/* ---------- FAQ accordion (multiple open allowed) ---------- */
export function mountAccordions(): Cleanup {
  const cleanups: Cleanup[] = [];
  document.querySelectorAll<HTMLButtonElement>('button[aria-controls][aria-expanded]').forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute('aria-controls')!);
    if (!panel || btn.closest('[aria-roledescription="carousel"]')) return;
    const bar = btn.querySelector<HTMLElement>('span.absolute.h-10.w-px');
    cleanups.push(
      on(btn, 'click', () => {
        const open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        if (bar) { bar.style.transition = `transform 300ms ${EASE}`; bar.style.transform = open ? 'rotate(90deg)' : 'none'; }
        const from = panel.offsetHeight;
        panel.style.height = 'auto';
        const to = open ? panel.scrollHeight : 0;
        panel.style.height = from + 'px';
        panel.toggleAttribute('inert', !open);
        panel.style.transition = `height 400ms ${EASE}, opacity 300ms ease`;
        requestAnimationFrame(() => {
          panel.style.height = to + 'px';
          panel.style.opacity = open ? '1' : '0';
        });
        const done = () => { if (open) panel.style.height = 'auto'; panel.removeEventListener('transitionend', done); };
        panel.addEventListener('transitionend', done);
      }),
    );
  });
  return () => cleanups.forEach((c) => c());
}

/* ---------- Pricing toggle (no-op when absent) ---------- */
export function mountPricing(): Cleanup {
  const root = document.getElementById('pricing');
  if (!root) return () => {};
  const btns = [...root.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')];
  if (btns.length < 2) return () => {};
  const pill = root.querySelector<HTMLElement>('span.rounded-4.bg-off-white.absolute.inset-0');
  const layers = [...root.querySelectorAll<HTMLElement>('.grid.overflow-clip, .grid')].filter(
    (g) => g.children.length === 2 && [...g.children].every((c) => c.classList.contains('col-start-1') && c.classList.contains('row-start-1')),
  );
  const select = (idx: number) => {
    btns.forEach((b, i) => {
      const act = i === idx;
      b.setAttribute('aria-pressed', String(act));
      b.classList.toggle('text-black', act);
      b.classList.toggle('text-ghost-grey', !act);
      b.classList.toggle('hover:text-white', !act);
    });
    if (pill) {
      const target = btns[idx];
      const first = pill.getBoundingClientRect();
      target.prepend(pill);
      const last = pill.getBoundingClientRect();
      pill.animate([{ transform: `translateX(${first.left - last.left}px)`, width: first.width + 'px' }, { transform: 'none', width: last.width + 'px' }], { duration: 450, easing: EASE });
    }
    layers.forEach((g) => {
      [...g.children].forEach((c, i) => {
        const el = c as HTMLElement;
        el.style.transition = `transform 500ms ${EASE}`;
        el.style.transform = i === idx ? 'none' : i < idx ? 'translateY(-100%)' : 'translateY(100%)';
        el.toggleAttribute('inert', i !== idx);
      });
    });
  };
  const cs = btns.map((b, i) => on(b, 'click', () => select(i)));
  return () => cs.forEach((c) => c());
}

/* ---------- Testimonials carousel ---------- */
export function mountCarousels(): Cleanup {
  const cleanups: Cleanup[] = [];
  document.querySelectorAll<HTMLElement>('[blossom-carousel]').forEach((track) => {
    const group = track.closest('[aria-roledescription="carousel"]')?.parentElement || track.parentElement!;
    const prev = group.querySelector<HTMLButtonElement>('button[aria-label="Previous slide"]');
    const next = group.querySelector<HTMLButtonElement>('button[aria-label="Next slide"]');
    const counterCol = [...group.querySelectorAll<HTMLElement>('p.tabular-nums > span:first-child .absolute.inset-x-0.top-0')].pop() ?? null;
    const slides = [...track.children] as HTMLElement[];
    const index = () => {
      const x = track.scrollLeft;
      let best = 0, d = Infinity;
      slides.forEach((s, i) => { const dd = Math.abs(s.offsetLeft - track.offsetLeft - x - (slides[0].offsetLeft - track.offsetLeft)); if (dd < d) { d = dd; best = i; } });
      return best;
    };
    const go = (i: number) => {
      const s = slides[Math.max(0, Math.min(slides.length - 1, i))];
      track.scrollTo({ left: s.offsetLeft - slides[0].offsetLeft, behavior: 'smooth' });
    };
    const sync = () => {
      const i = index();
      const maxed = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      if (prev) prev.disabled = i === 0 && track.scrollLeft < 4;
      if (next) next.disabled = maxed;
      if (counterCol) { counterCol.style.transition = `transform 500ms ${EASE}`; counterCol.style.transform = `translateY(${-(i + 1)}em)`; }
      slides.forEach((s, k) => s.querySelectorAll('[data-active]').forEach((a) => a.setAttribute('data-active', String(k === i))));
    };
    if (prev) cleanups.push(on(prev, 'click', () => go(index() - 1)));
    if (next) cleanups.push(on(next, 'click', () => go(index() + 1)));
    cleanups.push(on(track, 'scroll', sync, { passive: true }));
    // drag to scroll (fine pointers)
    let down = false, sx = 0, sl = 0;
    cleanups.push(on(track, 'pointerdown', (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = track.scrollLeft; track.style.scrollSnapType = 'none'; }));
    cleanups.push(on(window, 'pointermove', (e: PointerEvent) => { if (down) track.scrollLeft = sl - (e.clientX - sx); }));
    cleanups.push(on(window, 'pointerup', () => { if (!down) return; down = false; track.style.scrollSnapType = ''; go(index()); }));
    sync();
  });
  return () => cleanups.forEach((c) => c());
}

/* ---------- Newsletter / subscribe forms (local-only success state) ---------- */
export function mountForms(): Cleanup {
  const cleanups: Cleanup[] = [];
  document.querySelectorAll<HTMLFormElement>('form').forEach((form) => {
    // the hub's forms (chat, agents, Groves) handle their own submits
    if (form.dataset.formBound || form.closest('.hub')) return;
    form.dataset.formBound = '1';
    cleanups.push(
      on(form, 'submit', (e: SubmitEvent) => {
        e.preventDefault();
        const email = form.querySelector<HTMLInputElement>('input[type="email"], input[name="email"]');
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
          email.setAttribute('aria-invalid', 'true');
          email.style.borderColor = 'var(--color-accent)';
          email.focus();
          return;
        }
        if (email) { email.setAttribute('aria-invalid', 'false'); email.style.borderColor = ''; }
        const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]');
        let msg = form.querySelector<HTMLParagraphElement>('[data-form-msg]');
        if (!msg) {
          msg = document.createElement('p');
          msg.dataset.formMsg = '';
          msg.className = 'text-caption-10 mt-8 font-mono uppercase opacity-70';
          form.appendChild(msg);
        }
        msg.textContent = '> Subscribed. Check your inbox.';
        form.reset();
        if (btn) btn.disabled = true;
        setTimeout(() => btn && (btn.disabled = false), 2500);
      }),
    );
  });
  return () => cleanups.forEach((c) => c());
}

/* ---------- Reveal elements captured mid-animation ---------- */
export function mountReveals(): Cleanup {
  const els = [...document.querySelectorAll<HTMLElement>('[style*="opacity: 0.001"], [style*="opacity:0.001"]')];
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) {
      const el = e.target as HTMLElement;
      el.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE, fill: 'forwards' });
      el.style.opacity = '1';
      io.unobserve(el);
    }
  });
  els.forEach((el) => io.observe(el));
  return () => io.disconnect();
}

/* ---------- Overlay triggers → custom events handled by <Overlays/> ---------- */
export function mountOverlayTriggers(): Cleanup {
  const cleanups: Cleanup[] = [];
  document.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="dialog"]').forEach((b) => {
    const label = b.textContent || '';
    const kind = /reel/i.test(label) ? 'reel' : /learn/i.test(label) ? 'readme' : null;
    if (!kind) return;
    cleanups.push(on(b, 'click', () => window.dispatchEvent(new CustomEvent('site:overlay', { detail: kind }))));
  });
  return () => cleanups.forEach((c) => c());
}
