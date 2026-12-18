/* ============================================================
 * Shared helpers for the canvas effects (ASCII glyph rendering).
 * ============================================================ */

export const PHRASES = [
  'AURUM',
  'AGENTS MADE BY PEOPLE RUN BY EVERYONE',
  'LAUNCH AN AGENT IN A MINUTE',
  'PUBLISH IT TO THE NETWORK',
  'EARN POINTS WHEN OTHERS RUN IT',
  'NO AI SERVER IN BETWEEN',
  'BRING YOUR OWN OPENROUTER ACCOUNT',
  'FREE MODELS INCLUDED',
  'ROBINHOOD CHAIN LIVE',
  'POINTS ARE NOT A TOKEN',
  'YOUR FIRST AGENT IS A MINUTE AWAY',
];

export const TOKENS = [
  'AGENTS', 'CHAT', 'NETWORK', 'POINTS', 'GROVES', 'OPENROUTER', 'HAIKU', 'SONNET', 'OPUS', 'FREE MODELS',
  'USDG', 'CHAIN 4663', 'GAS', 'TPS', 'WALLET', 'SIWE', 'GATEWAY', '$5 CAP', 'PRICES', 'TEMPLATES',
];

export const NOISE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#%*+=-:.';

export const MONO = '"GeistMono", ui-monospace, monospace';

export function rand(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/** Size a canvas to its parent (or explicit size) at device pixel ratio. */
export function fit(canvas: HTMLCanvasElement, w?: number, h?: number) {
  const parent = canvas.parentElement!;
  const W = Math.max(1, Math.round(w ?? parent.clientWidth));
  const H = Math.max(1, Math.round(h ?? parent.clientHeight));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, W, H, dpr };
}

/** Value noise in 1D, smooth. */
export function noise1(x: number, seed = 1) {
  const i = Math.floor(x), f = x - i;
  const h = (n: number) => {
    const s = Math.sin((n + seed * 101.7) * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
}

export function inView(el: Element, margin = 200) {
  const r = el.getBoundingClientRect();
  return r.bottom > -margin && r.top < window.innerHeight + margin;
}

export function bgOf(el: Element | null): string | null {
  let cur: Element | null = el;
  for (let depth = 0; cur && depth < 3; depth++) {
    const c = getComputedStyle(cur).backgroundColor;
    if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c;
    cur = cur.firstElementChild;
  }
  return null;
}
