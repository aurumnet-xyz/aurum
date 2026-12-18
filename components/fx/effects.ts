/* ============================================================
 * Canvas + scroll effects, for the site.
 * Each mount* function attaches to the server-rendered markup
 * and returns a cleanup.
 * ============================================================ */
import { nodeGlobe } from './node-globe';
import { PHRASES, TOKENS, NOISE_CHARS, MONO, rand, fit, noise1, inView, bgOf } from './canvas-utils';

type Cleanup = () => void;
const raf = (fn: (t: number) => boolean | void): Cleanup => {
  let id = 0, alive = true;
  const loop = (t: number) => { if (!alive) return; fn(t); id = requestAnimationFrame(loop); };
  id = requestAnimationFrame(loop);
  return () => { alive = false; cancelAnimationFrame(id); };
};
const reduce = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ------------------------------------------------------------
 * 1. Glyph rows — the dim ASCII slogan wallpaper behind dark sections
 * ------------------------------------------------------------ */
export function mountGlyphRows(): Cleanup {
  const hosts = [...document.querySelectorAll<HTMLElement>('[data-glyph-rows]')];
  const items = hosts.map((host, idx) => {
    const canvas = host.querySelector('canvas')!;
    const r = rand(idx * 977 + 13);
    const rows: string[] = [];
    const build = (n: number) => {
      while (rows.length < n) {
        let s = '';
        while (s.length < 400) s += PHRASES[Math.floor(r() * PHRASES.length)] + ' · ';
        rows.push(s.slice(Math.floor(r() * 60)));
      }
    };
    const sphere = !!host.closest('#features');
    return { host, canvas, rows, build, r, sphere };
  });
  let last = 0;
  const stop = raf((t) => {
    if (t - last < 90) return; // ~11fps flicker
    last = t;
    for (const it of items) {
      if (!it.canvas || !inView(it.host)) continue;
      const { ctx, W, H } = fit(it.canvas);
      const bg = it.host.style.backgroundColor || '#1f1a12';
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      const fs = 12, lh = 14, cw = 7.75;
      const nRows = Math.ceil(H / lh) + 1, nCols = Math.ceil(W / cw) + 1;
      it.build(nRows);
      ctx.font = `400 ${fs}px ${MONO}`;
      ctx.textBaseline = 'top';
      const vh = window.innerHeight;
      const hostTop = it.host.getBoundingClientRect().top;
      const cx = W * 0.72, cy = clamp(vh / 2 - hostTop, vh / 2, H - vh / 2), rad = Math.min(W * 0.5, vh * 0.38);
      for (let y = 0; y < nRows; y++) {
        const row = it.rows[y];
        for (let x = 0; x < nCols; x++) {
          let ch = row[x % row.length];
          if (ch === ' ') continue;
          let a = it.sphere ? 0.07 : 0.045;
          if (it.sphere) {
            const dx = (x * cw - cx) / rad, dy = (y * lh - cy) / rad, d = dx * dx + dy * dy;
            if (d >= 1.15) continue;
            if (d >= 1) a = 0.03;
            else {
              const v = it.r();
              if (it.r() < 0.28) continue;
              if (v < 0.22) ch = NOISE_CHARS[Math.floor(it.r() * NOISE_CHARS.length)];
              const shade = Math.sqrt(1 - d);
              a = 0.04 + shade * (v < 0.5 ? 0.18 : v < 0.85 ? 0.42 : 0.75);
            }
          } else if (it.r() < 0.012) ch = NOISE_CHARS[Math.floor(it.r() * NOISE_CHARS.length)];
          ctx.fillStyle = `rgba(255,255,255,${a})`;
          ctx.fillText(ch, x * cw, y * lh + 1);
        }
      }
      if (it.r() < 0.3) { // mutate a few characters permanently
        const ri = Math.floor(it.r() * it.rows.length), ci = Math.floor(it.r() * 300);
        const s = it.rows[ri]; if (s) it.rows[ri] = s.slice(0, ci) + NOISE_CHARS[Math.floor(it.r() * NOISE_CHARS.length)] + s.slice(ci + 1);
      }
    }
  });
  return stop;
}

/* ------------------------------------------------------------
 * 2. Seams — pixel/glyph dissolve between dark and light rooms
 * ------------------------------------------------------------ */
export function mountSeams(): Cleanup {
  const seams = [...document.querySelectorAll<HTMLElement>('[data-seam]')];
  const items = seams.map((seam, i) => {
    const box = seam.firstElementChild as HTMLElement;
    const canvas = box.querySelector('canvas')!;
    const flow = (e: Element | null) => !!e && getComputedStyle(e).position !== 'fixed' && getComputedStyle(e).position !== 'absolute' && (e as HTMLElement).offsetHeight > 0;
    const prev = seam.previousElementSibling;
    let next = seam.nextElementSibling;
    while (next && !flow(next)) next = next.nextElementSibling;
    const footer = !next ? seam.closest('main')?.nextElementSibling ?? null : null;
    const top = (prev && (bgOf(prev.querySelector('.bg-black-dim')) || bgOf(prev))) || 'rgb(31,26,18)';
    const bottom = ((next || footer) && (bgOf((next || footer)!.querySelector(':scope > .bg-black-dim')) || bgOf(next || footer))) || 'rgb(251,248,241)';
    return { seam, box, canvas, top, bottom, seed: i + 3, r: rand(i * 31 + 7), up: box.className.includes('-bottom-2') };
  });
  const hash = (x: number, y: number, z: number) => {
    let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const rowText = (seed: number, y: number) => {
    let str = '';
    let i = Math.floor(hash(y, seed, 1) * TOKENS.length);
    while (str.length < 400) { str += TOKENS[i % TOKENS.length] + ' · '; i += 1 + Math.floor(hash(i, y, seed) * 5); }
    return str;
  };
  let last = 0;
  return raf((t) => {
    if (t - last < 90) return; last = t;
    for (const it of items) {
      if (!inView(it.box, 100)) continue;
      const { ctx, W, H } = fit(it.canvas, it.box.clientWidth, it.box.clientHeight);
      const prog = clamp(1 - it.box.getBoundingClientRect().top / window.innerHeight);
      const cw = 7.75, chh = 14;
      const cols = Math.ceil(W / cw), rows = Math.ceil(H / chh);
      ctx.clearRect(0, 0, W, H);
      if (!it.up) { ctx.fillStyle = it.top; ctx.fillRect(0, 0, W, H); }
      ctx.font = `500 11.5px ${MONO}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      const tick = Math.floor(t / 650);
      const mid = rows * (0.55 - prog * 0.12);
      for (let y = 0; y < rows; y++) {
        const str = rowText(it.seed, y);
        for (let x = 0; x < cols; x++) {
          const bnd = mid + (noise1(x / 22 + it.seed * 5, it.seed) - 0.5) * 5 + (noise1(x / 5, it.seed + 2) - 0.5) * 2;
          const d = bnd - y; // rows above the boundary (>0 = light side)
          const run = hash(Math.floor((x + y * 3) / 5), y, it.seed + 3);
          const flick = hash(x, y, it.seed + (hash(x, y, 9) < 0.08 ? tick : 0)) * (run < 0.45 ? 0.55 : 1.15);
          const v = hash(x, y, it.seed * 13 + 5);
          const chr = str[(x + it.seed * 11) % str.length];
          const px = Math.floor(x * cw), py = y * chh, cwx = Math.floor((x + 1) * cw) - px;
          if (d > 0) {
            const pDark = 0.8 * Math.exp(-d / 1.6);
            const pLetter = 0.28 * Math.exp(-d / 4);
            if (flick < pDark) {
              ctx.fillStyle = it.bottom; ctx.fillRect(px, py, cwx, chh);
              if (chr !== ' ' && v < 0.85) { ctx.fillStyle = it.top; ctx.fillText(chr, px + cw / 2, py + chh / 2 + 0.5); }
            } else if (flick < pDark + pLetter && chr !== ' ') {
              ctx.fillStyle = it.bottom; ctx.globalAlpha = 0.5; ctx.fillText(chr, px + cw / 2, py + chh / 2 + 0.5); ctx.globalAlpha = 1;
            }
          } else {
            if (!it.up) ctx.clearRect(px, py, cwx, chh);
            else { ctx.fillStyle = it.bottom; ctx.fillRect(px, py, cwx, chh); }
            const pLight = 0.35 * Math.exp(d / 1.4);
            const pLetter = 0.12 * Math.exp(d / 3);
            if (flick < pLight) {
              ctx.fillStyle = it.top; ctx.fillRect(px, py, cwx, chh);
              if (chr !== ' ') { ctx.fillStyle = it.bottom; ctx.fillText(chr, px + cw / 2, py + chh / 2 + 0.5); }
            } else if (flick < pLight + pLetter && chr !== ' ') {
              ctx.fillStyle = it.top; ctx.globalAlpha = 0.45; ctx.fillText(chr, px + cw / 2, py + chh / 2 + 0.5); ctx.globalAlpha = 1;
            }
          }
        }
      }
    }
  });
}

/* ------------------------------------------------------------
 * 3. ASCII image canvases (showcase screenshots, testimonial avatars)
 * ------------------------------------------------------------ */
export function mountAsciiImages(): Cleanup {
  const canvases = [...document.querySelectorAll<HTMLCanvasElement>('canvas[role="img"]')];
  const ramp = ' .:-=+*%##@';
  const draw = (canvas: HTMLCanvasElement, img: HTMLImageElement) => {
    const host = canvas.parentElement!;
    const { ctx, W, H } = fit(canvas, host.clientWidth, host.clientHeight);
    const cw = W < 120 ? 3 : 4.6, chh = W < 120 ? 4 : 9;
    const cols = Math.ceil(W / cw), rows = Math.ceil(H / chh);
    const off = document.createElement('canvas'); off.width = cols; off.height = rows;
    const o = off.getContext('2d', { willReadFrequently: true })!;
    // object-cover sampling
    const ir = img.naturalWidth / img.naturalHeight, cr = W / H;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
    if (ir > cr) { sw = sh * cr; sx = (img.naturalWidth - sw) / 2; } else { sh = sw / cr; sy = (img.naturalHeight - sh) / 2; }
    o.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
    const data = o.getImageData(0, 0, cols, rows).data;
    ctx.fillStyle = '#1f1a12'; ctx.fillRect(0, 0, W, H);
    // faint photographic underlay
    ctx.globalAlpha = 0.07; ctx.filter = 'grayscale(1)';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
    ctx.globalAlpha = 1; ctx.filter = 'none';
    ctx.font = `500 ${W < 120 ? chh + 1 : 7.6}px ${MONO}`; ctx.textBaseline = 'top';
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const l = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      const c = ramp[Math.min(ramp.length - 1, Math.floor(l * ramp.length))];
      if (c === ' ') continue;
      const g = Math.round(120 + l * 120);
      ctx.fillStyle = `rgb(${g},${Math.round(g * 0.86)},${Math.round(g * 0.6)})`;
      ctx.fillText(c, x * cw, y * chh);
    }
  };
  const cleanups: Cleanup[] = [];
  for (const canvas of canvases) {
    const card = canvas.closest('a, figure, li, article, div.relative') as HTMLElement | null;
    const img = (canvas.parentElement?.parentElement?.querySelector('img') || card?.querySelector('img')) as HTMLImageElement | null;
    if (!img) continue;
    const go = () => {
      draw(canvas, img);
      const wrap = canvas.parentElement!;
      if (wrap.classList.contains('opacity-0')) { wrap.classList.remove('opacity-0'); wrap.classList.add('opacity-100'); }
    };
    if (img.complete && img.naturalWidth) go(); else { img.loading = 'eager'; img.addEventListener('load', go, { once: true }); }
    const ro = new ResizeObserver(() => img.naturalWidth && go());
    ro.observe(canvas.parentElement!);
    cleanups.push(() => ro.disconnect());
  }
  return () => cleanups.forEach((c) => c());
}

/* ------------------------------------------------------------
 * 5. Hero dive — takeover, node globe zoom, fade, arrival scale
 * ------------------------------------------------------------ */
export function mountHero(): Cleanup {
  const track = document.querySelector<HTMLElement>('.dive-track');
  if (!track) return () => {};
  const stage = track.firstElementChild as HTMLElement;
  const canvas = stage.querySelector<HTMLCanvasElement>('[data-minimap-presence="hero-art"] canvas');
  const arrival = track.nextElementSibling as HTMLElement | null;
  const scales = arrival ? [...arrival.querySelectorAll<HTMLElement>('[data-dive-scale]')] : [];
  let p = 0;
  const desktop = () => window.innerWidth >= 1024;
  const update = () => {
    const dist = track.offsetHeight - window.innerHeight; // dive distance
    p = dist > 0 ? clamp(window.scrollY / dist) : 0;
    if (!desktop() || reduce()) { stage.style.setProperty('--takeover', '0'); stage.removeAttribute('data-lit'); return; }
    const take = clamp(p / 0.3);
    stage.style.setProperty('--takeover', take.toFixed(4));
    if (p >= 0.98) stage.setAttribute('data-lit', ''); else stage.removeAttribute('data-lit');
    const s = clamp((p - 0.75) / 0.25);
    for (const el of scales) el.style.transform = s < 1 ? `scale(${0.55 + 0.45 * s})` : '';
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  const stopV = canvas
    ? nodeGlobe(canvas, {
        reduce,
        getCenter: (W, H) => {
          const host = stage.querySelector<HTMLElement>('[data-minimap-presence="hero-art"]');
          if (!host || !desktop()) return [W / 2, H / 2];
          const hr = host.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
          const t = clamp(p / 0.3);
          const hx = hr.left - cr.left + hr.width / 2;
          return [hx + (W / 2 - hx) * t, H / 2];
        },
        getZoom: () => (desktop() ? 1 + Math.pow(clamp((p - 0.25) / 0.75), 2) * 6 : 1),
        getHole: () => {
          const W = canvas.parentElement!.clientWidth, H = canvas.parentElement!.clientHeight;
          const q = desktop() ? clamp((p - 0.3) / 0.68) : 0;
          return q <= 0 ? 0 : 6 + Math.pow(q, 2.2) * Math.hypot(W, H) * 0.6;
        },
      })
    : () => {};
  // Scroll cue button: dive in
  const cue = stage.querySelector<HTMLButtonElement>('button.group.text-caption-10');
  const onCue = () => window.scrollTo({ top: (track.offsetHeight - window.innerHeight) * 1.0, behavior: 'smooth' });
  cue?.addEventListener('click', onCue);
  return () => { stopV(); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); cue?.removeEventListener('click', onCue); };
}

/* ------------------------------------------------------------
 * 6. Footer resurface globe (home)
 * ------------------------------------------------------------ */
export function mountFooterVortex(): Cleanup {
  const root = document.querySelector<HTMLElement>('footer > .relative.isolate');
  if (!root) return () => {};
  const track = root.firstElementChild as HTMLElement; // 100svh + 80svh scroll track
  const eyeHost = root.querySelector<HTMLElement>('[style*="--eye"]');
  const copy = (root.querySelector<HTMLElement>('[data-minimap-presence="footer-copy"]') || eyeHost?.firstElementChild) as HTMLElement | null;
  const figure = root.querySelector<HTMLElement>('figure');
  const host = figure?.querySelector<HTMLElement>(':scope > div:first-child > div');
  if (!host || !figure) return () => {};
  host.className = 'relative size-full cursor-pointer overflow-hidden select-none';
  host.style.backgroundColor = 'transparent';
  figure.style.pointerEvents = 'auto';
  const tip = document.createElement('div');
  tip.setAttribute('aria-hidden', 'true');
  tip.className = 'text-caption-10 pointer-events-none absolute top-0 left-0 z-2 translate-x-20 translate-y-20 bg-[#2a2418] p-2 font-mono whitespace-nowrap text-[#fbf8f1] uppercase transition-opacity duration-150 select-none opacity-0';
  tip.textContent = 'Click & hold';
  host.appendChild(tip);
  const canvas = document.createElement('canvas');
  canvas.style.position = 'absolute'; canvas.style.inset = '0';
  host.appendChild(canvas);
  let p = 0;
  const update = () => {
    const r = track.getBoundingClientRect();
    const span = Math.max(1, r.height - window.innerHeight);
    p = clamp(-r.top / span);
    if (copy) { const o = clamp((p - 0.4) / 0.42); copy.style.opacity = String(o * o * (3 - 2 * o)); }
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
  canvas.style.pointerEvents = 'auto';
  const stop = nodeGlobe(canvas, {
    reduce,
    transparent: true,
    getZoom: () => 1.15 + p * 0.9,
    getHole: () => 0,
    getFade: () => { const f = clamp((p - 0.15) / 0.45); return f * f * (3 - 2 * f); },
    getCenter: (W) => [W / 2, window.innerHeight / 2],
  });
  return () => { stop(); canvas.remove(); tip.remove(); window.removeEventListener('scroll', update); };
}

/* ------------------------------------------------------------
 * 7. Estimate counter (~00 → ~40) + receipt printing
 * ------------------------------------------------------------ */
export function mountEstimate(): Cleanup {
  const counter = document.querySelector<HTMLElement>('[role="img"][aria-label^="~"]');
  if (!counter) return () => {};
  const total = parseInt(counter.getAttribute('aria-label')!.slice(1), 10) || 40;
  const cols = [...counter.querySelectorAll<HTMLElement>('span.absolute.inset-x-0')];
  const host = [...document.querySelectorAll<HTMLElement>('[style]')].find((e) => e.style.getPropertyValue('--rows'));
  if (!host) return () => {};
  const nRows = parseFloat(host.style.getPropertyValue('--rows')) || 35;
  const lead = parseFloat(host.style.getPropertyValue('--lead-rows')) || 0;
  const track = [...document.querySelectorAll<HTMLElement>('div.pointer-events-none.absolute.inset-x-0')].find((e) => e.className.includes('top-[-80svh]'));
  const clip = host.querySelector<HTMLElement>('[class*="clip-path"]');
  const qEl = host.querySelector<HTMLElement>('[class*="--q:"]');
  // every visual row of the ASCII receipt (bordered with | or +)
  const rows = clip ? [...clip.querySelectorAll<HTMLElement>('div.flex')].filter((r) => r.firstElementChild?.hasAttribute('data-fill')) : [];
  const items = rows
    .map((row, i) => ({ row, i, p: row.querySelector<HTMLElement>(':scope > p') }))
    .filter((x) => x.p && !x.p.classList.contains('text-dark-grey') && !x.p.classList.contains('font-medium'))
    .map((x) => ({ ...x, hrs: /∞/.test(x.p!.lastElementChild?.textContent || '') ? Infinity : parseInt((x.p!.lastElementChild?.textContent || '').replace(/[^0-9]/g, ''), 10) || 0 }));
  let last = -2;
  const update = () => {
    let p = 0;
    if (track) { const r = track.getBoundingClientRect(); p = clamp(-r.top / Math.max(1, r.height)); }
    (qEl || host).style.setProperty('--p', String(p));
    const q = Math.max(p, lead / nRows);
    const n = q * nRows;
    let hi = -1;
    items.forEach((it, k) => { if (it.i < n - 1) hi = k; });
    if (p >= 1) hi = -1;
    let h = 0;
    for (let k = 0; k <= (p >= 1 ? items.length - 1 : hi); k++) h += items[k].hrs;
    h = Math.min(total, h);
    if (cols[0]) cols[0].style.transform = `translateY(calc(${-Math.floor(h / 10)} * 1lh))`;
    if (cols[1]) cols[1].style.transform = `translateY(calc(${-h} * 1lh))`;
    if (hi !== last) {
      items.forEach((it, k) => { it.row.classList.toggle('bg-black', k === hi); it.row.classList.toggle('text-off-white', k === hi); });
      last = hi;
    }
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
  return () => window.removeEventListener('scroll', update);
}

/* ------------------------------------------------------------
 * 8. Minimap (top-right chrome)
 * ------------------------------------------------------------ */
export function mountMinimap(): Cleanup {
  const box = document.querySelector<HTMLElement>('[data-site-chrome].aspect-video');
  if (!box) return () => {};
  const layers = [...box.querySelectorAll<HTMLElement>('.will-change-transform')];
  const canvases = layers.map((l) => l.querySelector('canvas')!);
  const render = () => {
    const W = box.clientWidth;
    const docH = document.documentElement.scrollHeight;
    const scale = W / window.innerWidth;
    const H = Math.min(docH * scale, 4000);
    for (const c of canvases) {
      const { ctx } = fit(c, W, H);
      ctx.clearRect(0, 0, W, H);
      const blocks = document.querySelectorAll<HTMLElement>('main > *, footer');
      blocks.forEach((b) => {
        const r = b.getBoundingClientRect();
        const y = (r.top + window.scrollY) * scale, h = r.height * scale;
        const bg = bgOf(b.querySelector(':scope > .bg-black-dim')) || bgOf(b) || 'rgb(42,36,24)';
        ctx.fillStyle = bg; ctx.fillRect(0, y, W, h);
      });
      document.querySelectorAll<HTMLElement>('main h1, main h2, main h3, main p, main img, main a.rounded-8, footer p').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width) return;
        const color = getComputedStyle(el).color;
        ctx.fillStyle = color; ctx.globalAlpha = el.tagName === 'IMG' ? 0.5 : 0.75;
        ctx.fillRect(r.left * scale, (r.top + window.scrollY) * scale, Math.max(1, r.width * scale), Math.max(1, Math.min(r.height * scale, 3)));
        ctx.globalAlpha = 1;
      });
    }
  };
  const scroll = () => { const scale = box.clientWidth / window.innerWidth; layers.forEach((l) => (l.style.transform = `translateY(${-window.scrollY * scale}px)`)); };
  render(); scroll();
  const t = setTimeout(render, 1500);
  window.addEventListener('scroll', scroll, { passive: true });
  window.addEventListener('resize', render);
  return () => { clearTimeout(t); window.removeEventListener('scroll', scroll); window.removeEventListener('resize', render); };
}

/* ------------------------------------------------------------
 * 9. Reading progress bar (blog posts)
 * ------------------------------------------------------------ */
export function mountReadingProgress(): Cleanup {
  const bar = document.querySelector<HTMLElement>('main > .fixed.inset-x-0.top-0 > .bg-accent');
  if (!bar) return () => {};
  const article = document.querySelector('article') as HTMLElement;
  const update = () => {
    const r = article.getBoundingClientRect();
    bar.style.transform = `scaleX(${clamp(-r.top / Math.max(1, r.height - window.innerHeight))})`;
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
  return () => window.removeEventListener('scroll', update);
}
