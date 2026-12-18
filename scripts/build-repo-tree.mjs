// Builds components/pages/home/repo/trees.json from this project's own hub source,
// for the in-page file explorer on the home page. Run: node scripts/build-repo-tree.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'components/pages/home/repo/trees.json');
const INCLUDE = ['app/hub', 'components/hub', 'lib', 'package.json', 'THIRD_PARTY_NOTICES.md'];
const OPEN = new Set(['app', 'app/hub', 'lib']);

const README = `# Aurum

The open AI agent network. Launch an agent in a minute, publish it,
and earn points when other people run it.

## What is in here

- app/hub          the pages: agents, chat, network, points, prices, chain, wallet, gateway
- components/hub   the interface pieces those pages share
- lib              AI connection, agent runs, network storage, market and chain data
- app/api/net      the network API: documents, wallet sign-in, live updates

## How AI works

There is no AI server. Visitors click Connect AI, sign in at openrouter.ai
and approve a key for this site. The key lives in their tab for a day,
capped at $5. See lib/ai.ts.

## Run it

  npm install
  npm run dev

Open http://localhost:3000/hub. The network database is a SQLite file
in ./.data, created on first use.
`;

function walk(rel) {
  const abs = path.join(ROOT, rel);
  const name = path.basename(rel);
  if (fs.statSync(abs).isDirectory()) {
    const children = fs.readdirSync(abs).sort((a, b) => {
      const da = fs.statSync(path.join(abs, a)).isDirectory(), db = fs.statSync(path.join(abs, b)).isDirectory();
      return da === db ? a.localeCompare(b) : da ? -1 : 1;
    }).map((c) => walk(path.join(rel, c).replaceAll('\\', '/')));
    return { type: 'folder', name, ...(OPEN.has(rel) ? { open: true } : {}), children };
  }
  return { type: 'file', name, content: fs.readFileSync(abs, 'utf8') };
}

// nest included paths under their parent folders
const root = { type: 'folder', name: 'aurum', open: true, children: [] };
for (const rel of INCLUDE) {
  const parts = rel.split('/');
  let node = root;
  for (let i = 0; i < parts.length - 1; i++) {
    const sub = parts.slice(0, i + 1).join('/');
    let f = node.children.find((c) => c.name === parts[i] && c.type === 'folder');
    if (!f) node.children.push((f = { type: 'folder', name: parts[i], ...(OPEN.has(sub) ? { open: true } : {}), children: [] }));
    node = f;
  }
  node.children.push(walk(rel));
}
root.children.push({ type: 'file', name: 'README.md', content: README });
root.children.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'folder' ? -1 : 1));

fs.writeFileSync(OUT, JSON.stringify({ main: root }));
console.log('wrote', path.relative(ROOT, OUT), (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
