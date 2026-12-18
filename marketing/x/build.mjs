// Builds the X banner (1500x500) and profile photo (400x400) for Aurum as HTML pages,
// using the hero globe geometry (Fibonacci sphere + neighbour links + halo ring).
//   node build.mjs <path-to-Aurum>
import { writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.argv[2];
const font = (f) => encodeURI('file:///' + path.join(ROOT, 'public/fonts', f).replace(/\\/g, '/'));
const OUT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));

function globe({ n, R, cx, cy, linkDist, tilt = 0.42, turn = 0.5, nodeR = 1, linkW = 1, linkA = 0.55, ring = true, seed = 0 }) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996 + seed;
    let [x, yy, z] = [Math.cos(a) * r, y, Math.sin(a) * r];
    [x, z] = [x * Math.cos(turn) + z * Math.sin(turn), -x * Math.sin(turn) + z * Math.cos(turn)];
    [yy, z] = [yy * Math.cos(tilt) - z * Math.sin(tilt), yy * Math.sin(tilt) + z * Math.cos(tilt)];
    pts.push({ x: cx + x * R, y: cy - yy * R, z, big: i % 11 === 0 });
  }
  const f = (v) => +v.toFixed(2);
  let links = '';
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = pts[i], b = pts[j];
    const d = Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * R);
    if (d > linkDist * R) continue;
    const depth = ((a.z + b.z) / 2 + 1) / 2;
    links += `<path d="M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}" stroke="#B8912F" stroke-opacity="${f(linkA * (0.25 + depth * 0.75))}" stroke-width="${f(linkW * (0.6 + depth * 0.6))}"/>`;
  }
  const nodes = [...pts].sort((a, b) => a.z - b.z).map((p) => {
    const depth = (p.z + 1) / 2;
    const r = (p.big ? 2.3 : 1.25) * (0.5 + depth * 0.7) * nodeR;
    return `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(r)}" fill="url(#ball)" opacity="${f(0.4 + depth * 0.6)}"/>`;
  }).join('');
  const ringEl = ring
    ? `<ellipse cx="${cx}" cy="${cy}" rx="${f(R * 1.33)}" ry="${f(R * 0.3)}" transform="rotate(-12 ${cx} ${cy})" fill="none" stroke="#C9A227" stroke-opacity=".55" stroke-width="${f(linkW * 1.3)}"/>`
    : '';
  return { links, nodes, ringEl };
}

const defs = `<defs>
  <radialGradient id="ball" cx="35%" cy="30%" r="75%">
    <stop offset="0" stop-color="#FFF1B8"/><stop offset=".35" stop-color="#D4AF37"/><stop offset=".8" stop-color="#8A6A16"/><stop offset="1" stop-color="#5E470C"/>
  </radialGradient>
  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="#F4E2A6" stop-opacity=".55"/><stop offset="1" stop-color="#F4E2A6" stop-opacity="0"/>
  </radialGradient>
</defs>`;

const css = `
@font-face { font-family: Geist; src: url("${font('Geist-Variable.woff2')}") format('woff2'); font-weight: 100 900; }
@font-face { font-family: GeistMono; src: url("${font('GeistMono-Variable.woff2')}") format('woff2'); font-weight: 100 900; }
* { margin: 0; box-sizing: border-box; }
html, body { overflow: hidden; }`;

// ---------- banner 1500x500 ----------
{
  const W = 1500, H = 500;
  // globe on the right; the profile photo covers the bottom-left on X, so text sits left-middle, above it
  const g = globe({ n: 140, R: 205, cx: 1170, cy: 240, linkDist: 0.52, nodeR: 4.4, linkW: 1.6, linkA: 0.7 });
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}
body { width: ${W}px; height: ${H}px; background: #FBF8F1; position: relative; font-family: Geist; color: #2A2418; }
.panel { position: absolute; inset: 0 0 0 auto; width: 720px; background: linear-gradient(90deg, #FBF8F1 0%, #F4EEDF 38%); }
.grain { position: absolute; inset: 0; opacity: .05; background-image: radial-gradient(#2A2418 1px, transparent 1px); background-size: 6px 6px; }
.copy { position: absolute; left: 96px; top: 62px; width: 820px; }
.eyebrow { font-family: GeistMono; font-size: 15px; letter-spacing: .14em; text-transform: uppercase; color: #8A6A16; display: flex; align-items: center; gap: 10px; }
.eyebrow i { width: 8px; height: 8px; border-radius: 50%; background: #C9A227; box-shadow: 0 0 0 4px rgba(201,162,39,.18); }
h1 { font-size: 60px; line-height: 1.04; letter-spacing: -.035em; font-weight: 500; margin-top: 22px; }
h1 b { font-weight: 500; color: #B8912F; }
.tags { margin-top: 24px; display: flex; gap: 10px; flex-wrap: wrap; font-family: GeistMono; font-size: 13.5px; text-transform: uppercase; letter-spacing: .06em; }
.tags span { border: 1px solid rgba(42,36,24,.18); border-radius: 6px; padding: 7px 11px; background: rgba(255,255,255,.55); }
.url { position: absolute; right: 56px; bottom: 34px; font-family: GeistMono; font-size: 15px; letter-spacing: .08em; color: #2A2418; background: #FBF8F1; border: 1px solid rgba(42,36,24,.15); border-radius: 6px; padding: 8px 12px; }
svg { position: absolute; inset: 0; }
</style></head><body>
<div class="panel"></div><div class="grain"></div>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs}
  <circle cx="1170" cy="240" r="300" fill="url(#glow)"/>
  ${g.links}${g.ringEl}${g.nodes}
</svg>
<div class="copy">
  <div class="eyebrow"><i></i>The open AI agent network</div>
  <h1>Agents made by people,<br><b>run by everyone.</b></h1>
  <div class="tags"><span>Launch an agent</span><span>Earn points</span><span>Quantum wallet scan</span></div>
</div>
<div class="url">aurumnet.xyz</div>
</body></html>`;
  writeFileSync(path.join(OUT, 'banner.html'), html);
}

// ---------- profile photo 400x400 (X crops it to a circle) ----------
{
  const S = 400;
  const g = globe({ n: 60, R: 112, cx: 200, cy: 204, linkDist: 0.78, nodeR: 4.6, linkW: 2.4, linkA: 0.85, turn: 0.55 });
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}
body { width: ${S}px; height: ${S}px; background: radial-gradient(circle at 50% 42%, #3A3120 0%, #241E13 55%, #17130C 100%); }
svg { position: absolute; inset: 0; }
</style></head><body>
<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${defs}
  <circle cx="200" cy="204" r="150" fill="url(#glow)" opacity=".35"/>
  ${g.links.replaceAll('#B8912F', '#D4AF37')}${g.ringEl}${g.nodes}
</svg></body></html>`;
  writeFileSync(path.join(OUT, 'avatar.html'), html);
}
console.log('ok', OUT);
