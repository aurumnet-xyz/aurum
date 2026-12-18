// Renders the media for the Aurum X posts into ./media.
//   node render.mjs            (needs puppeteer-core, Microsoft Edge and ffmpeg)
// 1. Takes real screenshots of the live site (header hidden, so no "CA" chip).
// 2. Renders each scene of scenes.html as PNG, GIF or MP4.
// 3. Refuses any capture whose visible text holds a 0x… address or a "CA" label.
import { mkdirSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(process.env.PUPPETEER_FROM || import.meta.url);
const puppeteer = require('puppeteer-core');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const SITE = process.env.SITE || 'https://aurum.54-66-155-56.sslip.io';
const OUT = path.join(HERE, 'media'), SHOTS = path.join(HERE, 'shots'), TMP = path.join(HERE, '.frames');
for (const d of [OUT, SHOTS]) mkdirSync(d, { recursive: true });

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const want = (n) => !ONLY || ONLY.some((o) => n.includes(o));
const BAD = /0x[0-9a-fA-F]{6,}|\bCA\b|contract address/i;
const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--hide-scrollbars', '--allow-file-access-from-files'] });

// ---------- 1. live screenshots ----------
async function siteShot(name, url, { width = 1200, height = 1000, prep, clip }) {
  if (!want(name)) return;
  const p = await browser.newPage();
  await p.setViewport({ width, height, deviceScaleFactor: 2 });
  await p.goto(SITE + url, { waitUntil: 'networkidle2', timeout: 60000 });
  await p.addStyleTag({ content: '[data-site-chrome]{display:none!important} footer{display:none!important} .hub{padding-top:40px!important} nextjs-portal{display:none!important}' });
  if (prep) await prep(p);
  await new Promise((r) => setTimeout(r, 800));
  const box = await clip(p);
  const text = await p.evaluate(({ x, y, width, height }) => {
    // visible text inside the clip, inputs included
    const out = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const r = w.currentNode.parentElement.getBoundingClientRect();
      if (r.bottom > y && r.top < y + height && r.right > x && r.left < x + width && getComputedStyle(w.currentNode.parentElement).visibility !== 'hidden') out.push(w.currentNode.textContent);
    }
    document.querySelectorAll('input').forEach((i) => { const r = i.getBoundingClientRect(); if (r.bottom > y && r.top < y + height) out.push(i.value); });
    return out.join(' ');
  }, box);
  if (BAD.test(text)) throw new Error(`${name}: capture shows an address or CA: ${text.match(BAD)[0]}`);
  await p.screenshot({ path: path.join(SHOTS, name + '.png'), clip: box });
  await p.close();
  console.log('shot', name);
}
const rectOf = (sel, pad = 0, maxH = 99999) => async (p) => p.evaluate((sel, pad, maxH) => {
  const r = document.querySelector(sel).getBoundingClientRect();
  return { x: Math.max(0, r.left - pad), y: Math.max(0, r.top - pad + scrollY), width: r.width + pad * 2, height: Math.min(r.height + pad * 2, maxH) };
}, sel, pad, maxH);

await siteShot('quantum', '/hub/quantum', {
  prep: async (p) => {
    // scan the burn address, then hide the input row and every printed address before the capture
    await p.type('input[type="text"]', '0x000000000000000000000000000000000000dEaD');
    await p.keyboard.press('Enter');
    await p.waitForFunction(() => document.querySelectorAll('tbody tr').length >= 5 && !/reading/i.test(document.querySelector('.hub-wrap').innerText), { timeout: 60000 });
    await p.evaluate(() => {
      document.querySelectorAll('form, .hub-bar, h1, .hub-lede, .hub-eyebrow, details').forEach((e) => (e.style.display = 'none'));
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) w.currentNode.textContent = w.currentNode.textContent.replace(/0x[0-9a-fA-F]{4,}(…[0-9a-fA-F]+)?/g, 'this wallet');
    });
  },
  clip: rectOf('.hub-wrap', 0, 900),
});
await siteShot('agents', '/hub/agents', { clip: rectOf('.hub-wrap', 0, 880) });
await siteShot('prices', '/hub/prices', { prep: (p) => p.evaluate(() => document.querySelector('.hub-bar').remove()), clip: rectOf('.hub-wrap', 0, 760) });
await siteShot('chain', '/hub/chain', {
  prep: (p) => p.evaluate(() => { document.querySelector('.hub-bar').remove(); }),
  clip: async (p) => p.evaluate(() => {
    // headline + the first stats row + the blocks chart, stopping before any block number or token address
    const top = document.querySelector('.hub-wrap h1').getBoundingClientRect().top + scrollY - 10;
    const bars = document.querySelector('.hub-bars').getBoundingClientRect();
    const r = document.querySelector('.hub-wrap').getBoundingClientRect();
    return { x: r.left, y: top, width: r.width, height: bars.bottom + scrollY + 50 - top };
  }),
});

// ---------- 2. scenes ----------
const sceneUrl = (s, shot = '') => pathToFileURL(path.join(HERE, 'scenes.html')).href + `?s=${s}` + (shot ? `&shot=${encodeURIComponent(pathToFileURL(path.join(SHOTS, shot + '.png')).href)}` : '');
async function openScene(s, shot) {
  const p = await browser.newPage();
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.goto(sceneUrl(s, shot), { waitUntil: 'networkidle0' });
  await p.evaluate(() => document.fonts.ready);
  const text = await p.evaluate(() => document.body.innerText);
  if (BAD.test(text)) throw new Error(`${s}: scene text shows an address or CA`);
  return p;
}
async function photo(file, s, shot) {
  if (!want(file)) return;
  const p = await openScene(s, shot);
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
  await p.evaluate(() => window.render(0));
  await p.screenshot({ path: path.join(OUT, file + '.png') });
  await p.close();
  console.log('photo', file);
}
async function frames(s, fps) {
  const p = await openScene(s);
  const dur = await p.evaluate(() => window.SCENE.dur);
  rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP);
  const n = Math.round(dur * fps);
  for (let i = 0; i < n; i++) {
    await p.evaluate((t) => window.render(t), i / fps);
    await p.screenshot({ path: path.join(TMP, `f${String(i).padStart(4, '0')}.png`) });
  }
  await p.close();
}
const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args]);
async function gif(file, s) {
  if (!want(file)) return;
  await frames(s, 20);
  const pal = path.join(TMP, 'pal.png');
  ff(['-framerate', '20', '-i', path.join(TMP, 'f%04d.png'), '-vf', 'scale=1200:-1:flags=lanczos,palettegen=max_colors=160', pal]);
  ff(['-framerate', '20', '-i', path.join(TMP, 'f%04d.png'), '-i', pal, '-lavfi', 'scale=1200:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=sierra2_4a', '-loop', '0', path.join(OUT, file + '.gif')]);
  console.log('gif', file);
}
async function video(file, s) {
  if (!want(file)) return;
  await frames(s, 30);
  ff(['-framerate', '30', '-i', path.join(TMP, 'f%04d.png'), '-vf', 'scale=1920:1080:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-movflags', '+faststart', path.join(OUT, file + '.mp4')]);
  console.log('video', file);
}

// before launch (01-05), in posting order
await photo('01-teaser', 'teaser');
await gif('02-every-node', 'nodes');
await photo('03-how-it-works', 'how');
await photo('04-quantum-scanner', 'quantum', 'quantum');
await video('05-launching-soon', 'soon');
// launch day and after (06-15)
await video('06-aurum-is-live', 'live');
await photo('07-launch-an-agent', 'agents', 'agents');
await gif('08-earn-points', 'points');
await photo('09-no-ai-server', 'keys');
await photo('10-quantum-verdicts', 'verdicts');
await photo('11-model-prices', 'prices', 'prices');
await photo('12-robinhood-chain', 'chain', 'chain');
await photo('13-gateway', 'gateway');
await photo('14-free-to-use', 'free');
await video('15-agents-made-by-people', 'outro');

rmSync(TMP, { recursive: true, force: true });
await browser.close();
console.log('done →', OUT);
