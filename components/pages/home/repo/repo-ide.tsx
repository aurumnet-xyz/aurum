'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import trees from './trees.json';
import { Svg4517f327 as IconFiles, Svg7d9f6916 as IconTerminal, Svg930dad69 as IconSearch, Svg134bdc63 as IconClose, Svg62ba2c1b as IconCommits } from '@/components/generated/icons';
import { highlight } from './highlight';

/* ============================================================
 * RepoIde — "This is the actual repo." in-page IDE.
 * File explorer, editable buffer with syntax colours, minimap,
 * terminal with a handful of commands. Data: scripts/build-repo-tree.mjs.
 * ============================================================ */
type FileNode = { type: 'file'; name: string; content: string };
type FolderNode = { type: 'folder'; name: string; open?: boolean; children: Node[] };
type Node = FileNode | FolderNode;
type Edition = 'main';

const TREES = trees as unknown as Record<Edition, FolderNode>;
const ROW = 'flex w-full items-center gap-8 py-12 pr-10 text-left font-mono text-caption-10 uppercase tracking-wide outline-none transition-colors duration-100 lg:gap-6 lg:py-3 cursor-pointer';
const LINE = 'relative block min-h-lh [counter-increment:line] before:absolute before:right-full before:pr-12 before:text-white/25 before:content-[counter(line)] lg:before:hidden';

/* ---------- icons ---------- */
const sv = { viewBox: '0 0 16 16', 'aria-hidden': true, fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const FOLDER = 'M2.2 5.3c0-.77.53-1.4 1.3-1.4h2.7c.4 0 .77.18 1.02.5l.5.65c.25.32.62.5 1.02.5h3.5c.77 0 1.3.63 1.3 1.4v4.5c0 .77-.53 1.4-1.3 1.4H3.5c-.77 0-1.3-.63-1.3-1.4V5.3Z';
function Chevron({ open }: { open: boolean }) {
  return <svg {...sv} strokeWidth={1.4} className={`size-[0.85em] shrink-0 opacity-50 transition-transform duration-200 ease-out motion-reduce:transition-none${open ? ' rotate-90' : ''}`}><path d="M6 4l4 4-4 4" /></svg>;
}
function FolderIcon({ open }: { open: boolean }) {
  return (
    <svg {...sv} className="size-[1.05em] shrink-0">
      {open && <path d={FOLDER} fill="currentColor" stroke="none" opacity="0.3" />}
      <path d={FOLDER} strokeWidth="1.1" />
    </svg>
  );
}
function FileIcon({ name }: { name: string }) {
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  const cls = 'size-[1.05em] shrink-0 text-current/70';
  if (ext === 'tsx' || ext === 'jsx' || ext === 'astro')
    return <svg {...sv} className={cls}><circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none" /><ellipse cx="8" cy="8" rx="6" ry="2.3" strokeWidth="0.9" /><ellipse cx="8" cy="8" rx="6" ry="2.3" strokeWidth="0.9" transform="rotate(60 8 8)" /><ellipse cx="8" cy="8" rx="6" ry="2.3" strokeWidth="0.9" transform="rotate(120 8 8)" /></svg>;
  if (['ts', 'mjs', 'js', 'cjs', 'mts'].includes(ext))
    return <svg {...sv} className={cls}><path d="M6 5.5 3.5 8 6 10.5" /><path d="M10 5.5 12.5 8 10 10.5" /><path d="M9 4.8 7 11.2" strokeWidth="1" /></svg>;
  if (ext === 'json' || ext === 'jsonc')
    return <svg {...sv} className={cls}><path d="M6.7 4c-1 0-1.4.5-1.4 1.4v1c0 .8-.3 1.2-1 1.6.7.4 1 .8 1 1.6v1c0 .9.4 1.4 1.4 1.4" /><path d="M9.3 4c1 0 1.4.5 1.4 1.4v1c0 .8.3 1.2 1 1.6-.7.4-1 .8-1 1.6v1c0 .9-.4 1.4-1.4 1.4" /></svg>;
  if (['example', 'gitignore', 'npmrc', 'nvmrc', 'yml', 'yaml', 'toml', 'env'].includes(ext))
    return <svg {...sv} className={cls}><path d="M3 5.6h4.1" /><path d="M10.7 5.6h2.3" /><circle cx="8.9" cy="5.6" r="1.4" /><path d="M3 10.4h2.3" /><path d="M8.9 10.4h4.1" /><circle cx="7.1" cy="10.4" r="1.4" /></svg>;
  return (
    <svg {...sv} className={cls}>
      <path d="M4.3 2.6h4.8L12 5.5V13a.6.6 0 0 1-.6.6H4.3a.6.6 0 0 1-.6-.6V3.2a.6.6 0 0 1 .6-.6Z" />
      <path d="M9 2.8v2.8h2.8" />
      {(ext === 'md' || ext === 'mdx' || ext === 'txt') && (<><path d="M5.7 8.6h4.1" strokeWidth="0.95" /><path d="M5.7 10.6h4.1" strokeWidth="0.95" /></>)}
    </svg>
  );
}

/* ---------- tree helpers ---------- */
function collectOpen(n: Node, path: string, out: Set<string>) {
  if (n.type !== 'folder') return;
  if (n.open) out.add(path);
  n.children.forEach((c) => collectOpen(c, `${path}/${c.name}`, out));
}
function flatFiles(n: Node, path: string, out: { path: string; node: FileNode }[] = []) {
  if (n.type === 'file') out.push({ path, node: n });
  else n.children.forEach((c) => flatFiles(c, `${path}/${c.name}`, out));
  return out;
}
function treeText(n: FolderNode, prefix = '', depth = 0, max = 2): string[] {
  const lines: string[] = [];
  n.children.forEach((c, i) => {
    const last = i === n.children.length - 1;
    lines.push(`${prefix}${last ? '`-- ' : '|-- '}${c.name}${c.type === 'folder' ? '/' : ''}`);
    if (c.type === 'folder' && depth < max - 1) lines.push(...treeText(c, prefix + (last ? '    ' : '|   '), depth + 1, max));
  });
  return lines;
}

function TreeItem({ node, path, depth, openSet, toggle, current, select }: { node: Node; path: string; depth: number; openSet: Set<string>; toggle: (p: string) => void; current: string; select: (p: string) => void }) {
  const pad = { paddingLeft: `${10 + depth * 14}px` };
  if (node.type === 'folder') {
    const open = openSet.has(path);
    return (
      <li>
        <button type="button" aria-expanded={open} style={pad} onClick={() => toggle(path)} className={`${ROW} text-white/60 hover:bg-white/4 hover:text-white/90`}>
          <Chevron open={open} />
          <FolderIcon open={open} />
          <span className="whitespace-nowrap">{node.name}</span>
        </button>
        <div className="grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none" style={{ gridTemplateRows: open ? '1fr' : '0fr' }}>
          <div className="overflow-hidden">
            <ul>
              {open && node.children.map((c) => (
                <TreeItem key={c.name} node={c} path={`${path}/${c.name}`} depth={depth + 1} openSet={openSet} toggle={toggle} current={current} select={select} />
              ))}
            </ul>
          </div>
        </div>
      </li>
    );
  }
  const active = current === path;
  return (
    <li>
      <button type="button" aria-current={active || undefined} style={pad} onClick={() => select(path)} className={`${ROW} ${active ? 'bg-white/6 text-white' : 'text-white/55 hover:bg-white/4 hover:text-white/90'}`}>
        <span className="size-[0.85em] shrink-0" aria-hidden="true" />
        <FileIcon name={node.name} />
        <span className="whitespace-nowrap">{node.name}</span>
      </button>
    </li>
  );
}

type TermLine = { kind: 'cmd' | 'out' | 'link'; text: string };

export default function RepoIde() {
  const router = useRouter();
  const edition: Edition = 'main';
  const root = TREES[edition];
  const rootPath = root.name;
  const files = useMemo(() => flatFiles(root, rootPath), [root, rootPath]);
  const readme = `${rootPath}/README.md`;

  const [openSet, setOpenSet] = useState<Set<string>>(() => { const s = new Set<string>(); collectOpen(TREES.main, TREES.main.name, s); return s; });
  const [tabs, setTabs] = useState<string[]>([readme]);
  const [current, setCurrent] = useState(readme);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [termOpen, setTermOpen] = useState(true);
  const [termLines, setTermLines] = useState<TermLine[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState<string | null>(null);
  const [sidebarW, setSidebarW] = useState(240);
  const [termH, setTermH] = useState(200);
  const [scrollY, setScrollY] = useState(0);
  const [viewH, setViewH] = useState(1);
  const [totalH, setTotalH] = useState(1);
  const [scale, setScale] = useState(0.879121);

  const shellRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLPreElement>(null);
  const termRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const node = files.find((f) => f.path === current)?.node;
  const content = edits[current] ?? node?.content ?? '';
  const lines = useMemo(() => content.split('\n'), [content]);
  const fileName = current.split('/').pop() || '';
  const hl = useMemo(() => highlight(content, fileName), [content, fileName]);

  const toggle = useCallback((p: string) => setOpenSet((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n; }), []);
  const select = useCallback((p: string) => { setTabs((t) => (t.includes(p) ? t : [...t, p])); setCurrent(p); setDrawer(false); }, []);
  const closeTab = (p: string) => setTabs((t) => { const n = t.filter((x) => x !== p); if (current === p) setCurrent(n[n.length - 1] ?? ''); return n; });

  /* ---------- scroll sync between textarea / highlight / gutter ---------- */
  const syncScroll = () => {
    const ta = taRef.current; if (!ta) return;
    if (preRef.current) { preRef.current.scrollTop = ta.scrollTop; preRef.current.scrollLeft = ta.scrollLeft; }
    if (gutterRef.current) gutterRef.current.style.transform = `translateY(${-ta.scrollTop}px)`;
    setScrollY(ta.scrollTop); setViewH(ta.clientHeight); setTotalH(ta.scrollHeight || 1);
  };
  useEffect(() => { if (taRef.current) { taRef.current.scrollTop = 0; syncScroll(); } }, [current]);

  /* ---------- keyboard shortcuts (Ctrl+J terminal, Ctrl+K search) ---------- */
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'j') { e.preventDefault(); setTermOpen((o) => !o); }
      if (k === 'k') { e.preventDefault(); setSearch((s) => (s === null ? '' : null)); }
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, []);

  /* ---------- scroll-driven scale ("bleed" to full width) ---------- */
  useEffect(() => {
    const shell = shellRef.current!;
    const fn = () => {
      const r = shell.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight * 1.1)));
      const s = 0.879121 + (1 - 0.879121) * p;
      setScale(s);
    };
    fn();
    window.addEventListener('scroll', fn, { passive: true });
    window.addEventListener('resize', fn);
    return () => { window.removeEventListener('scroll', fn); window.removeEventListener('resize', fn); };
  }, []);

  /* ---------- terminal ---------- */
  const prompt = `~/${rootPath} > `;
  const run = (raw: string) => {
    const cmd = raw.trim();
    const out: TermLine[] = [{ kind: 'cmd', text: cmd }];
    const say = (t: string) => out.push({ kind: 'out', text: t });
    const [c, ...args] = cmd.split(/\s+/);
    switch (c) {
      case '': break;
      case 'help': say('available: git, ls, tree, agents, cat <file>, open <file>, open-hub, clear'); break;
      case 'ls': say(root.children.map((n) => n.name + (n.type === 'folder' ? '/' : '')).join('  ')); break;
      case 'tree': say(rootPath + '/'); treeText(root).forEach(say); break;
      case 'git':
        if (args[0] === 'status') say('On branch main\nnothing to commit, working tree clean');
        else ['* (HEAD -> main) feat: gateway install guide', '* feat: robinhood chain and usdg stats', '* feat: live model prices', '|\\', '| * feat: groves and the points board', '|/', '* feat: publish agents to the network', '* feat: agents, chat and connect ai'].forEach(say);
        break;
      case 'agents': say('templates:\n  🦉 Research scout\n  🦊 Inbox writer\n  🤖 Code explainer\n  🐙 Compare tool\n  🌱 Idea sprout\n  🐝 Meeting summarizer\nlaunch one at /hub/agents'); break;
      case 'cat':
      case 'open': {
        const f = files.find((x) => x.path.toLowerCase().endsWith('/' + (args.join(' ') || '').toLowerCase()));
        if (!f) say(`${c}: ${args.join(' ') || '(missing operand)'}: No such file`);
        else if (c === 'open') select(f.path);
        else f.node.content.split('\n').slice(0, 40).forEach(say);
        break;
      }
      case 'open-hub': router.push('/hub'); say('opening the hub…'); break;
      case 'clear': setTermLines([]); return;
      default: say(`command not found: ${c}. try: git, ls, tree, agents, cat README.md`);
    }
    setTermLines((l) => [...l, ...out]);
    requestAnimationFrame(() => termRef.current?.scrollTo({ top: 1e6 }));
  };

  /* ---------- resizers ---------- */
  const drag = (axis: 'x' | 'y' | 'xy') => (e: React.PointerEvent) => {
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY, w0 = sidebarW, h0 = termH;
    const move = (ev: PointerEvent) => {
      if (axis !== 'y') setSidebarW(Math.max(160, Math.min(480, w0 + (ev.clientX - sx) / scale)));
      if (axis !== 'x') setTermH(Math.max(80, Math.min(480, h0 - (ev.clientY - sy) / scale)));
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };

  /* ---------- minimap ---------- */
  const lineH = 3.09043;
  const mmH = Math.max(1, lines.length * lineH);
  const thumbH = Math.max(12, (viewH / totalH) * mmH);
  const thumbY = (scrollY / totalH) * mmH;
  const minimapClick = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientY - r.top) / r.height;
    if (taRef.current) { taRef.current.scrollTop = ratio * totalH - viewH / 2; syncScroll(); }
  };

  const searchResults = search !== null ? files.filter((f) => f.node.name.toLowerCase().includes(search.toLowerCase())).slice(0, 12) : [];

  return (
    <div ref={shellRef} className="relative motion-safe:h-[calc(100svh+var(--repo-distance))] motion-reduce:h-[calc(100svh-(--spacing(144)))] motion-reduce:px-16 lg:motion-reduce:h-[calc(100svh-(--spacing(160)))] lg:motion-reduce:px-80">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-16 top-0 h-0 lg:inset-x-80" />
      <div
        ref={pinRef}
        data-minimap-pin="true"
        data-bleed={scale > 0.999 ? '' : undefined}
        className="not-data-bleed:pointer-events-none h-full motion-safe:sticky motion-safe:-top-6 motion-safe:-mx-6 motion-safe:h-[calc(100svh+(--spacing(12)))] lg:motion-safe:-top-8 lg:motion-safe:-mx-8 lg:motion-safe:h-[calc(100svh+(--spacing(16)))]"
        style={{ transform: `scale(${scale})`, transformOrigin: '50% 0% 0px' }}
      >
        <div className="h-full w-full pointer-events-auto">
          <div className="rounded-8 ring-black-deep p-6 shadow-lg ring transition-colors duration-300 lg:p-8 bg-black-deep h-full" style={{ backgroundImage: 'repeating-conic-gradient(rgba(255,255,255,0.22) 0% 25%, transparent 0% 50%)', backgroundSize: '4px 4px' }}>
            <div className="rounded-4 relative isolate flex h-full flex-col overflow-hidden bg-black text-white ring-1 ring-white/10 in-data-bleed:rounded-none">
              {/* ---------- Title bar ---------- */}
              <div className="relative flex h-48 shrink-0 items-center justify-center border-b border-white/10 px-16 lg:h-34">
                <div className="absolute top-1/2 left-0 flex -translate-y-1/2 items-center gap-4 lg:left-8">
                  <button type="button" aria-label="Open files" aria-expanded={drawer} onClick={() => setDrawer(true)} className="flex size-44 cursor-pointer items-center justify-center text-white lg:hidden">
                    <IconFiles className="shrink-0 size-16" />
                  </button>
                </div>
                <span className="text-caption-10 hidden max-w-1/3 truncate font-mono tracking-wide text-white/40 uppercase lg:block">This is the actual repo.</span>
                <div className="absolute top-1/2 right-0 flex -translate-y-1/2 items-center lg:right-8 lg:gap-4">
                  <button type="button" aria-label={termOpen ? 'Hide terminal' : 'Show terminal'} aria-pressed={termOpen} onClick={() => setTermOpen((o) => !o)} className={`rounded-4 flex size-44 cursor-pointer items-center justify-center transition-colors hover:text-white lg:size-auto lg:gap-6 lg:px-6 lg:py-4 lg:hover:bg-white/10 ${termOpen ? 'text-white lg:bg-white/10 lg:text-white/80' : 'text-white/40'}`}>
                    <IconTerminal className="shrink-0 size-16 lg:size-14" />
                    <kbd className="rounded-4 hidden border border-white/15 px-5 py-1 font-mono text-[11px] leading-none text-white/55 sm:inline-block">Ctrl J</kbd>
                  </button>
                  <button type="button" aria-label="Search files" onClick={() => setSearch((s) => (s === null ? '' : null))} className="rounded-4 flex size-44 cursor-pointer items-center justify-center text-white/40 transition-colors hover:text-white lg:size-auto lg:gap-6 lg:px-6 lg:py-4 lg:hover:bg-white/10">
                    <IconSearch className="shrink-0 size-16 lg:size-14" />
                    <kbd className="rounded-4 hidden border border-white/15 px-5 py-1 font-mono text-[11px] leading-none text-white/55 sm:inline-block">Ctrl K</kbd>
                  </button>
                </div>
              </div>

              {/* ---------- Body ---------- */}
              <div className="flex min-h-0 flex-1 lg:relative">
                <button type="button" aria-label="Close files" tabIndex={-1} onClick={() => setDrawer(false)} className={`bg-black-deep/60 absolute inset-0 z-3 transition-opacity duration-200 motion-reduce:transition-none lg:hidden ${drawer ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />
                <aside
                  style={{ '--sidebar-w': `${sidebarW}px` } as React.CSSProperties}
                  className={`absolute inset-y-0 left-0 z-4 flex w-[min(--spacing(318),85%)] shrink-0 flex-col border-r border-white/15 bg-black shadow-2xl transition-[translate,visibility] duration-200 ease-out motion-reduce:transition-none lg:static lg:z-auto lg:w-(--sidebar-w) lg:max-w-[60%] lg:border-r-0 lg:bg-transparent lg:shadow-none lg:transition-none ${drawer ? 'visible translate-x-0' : 'invisible -translate-x-full'} lg:visible lg:translate-x-0`}
                >
                  <div className="text-caption-10 flex h-48 shrink-0 items-center justify-between border-b border-white/10 pl-16 font-mono tracking-wide text-white/40 uppercase lg:hidden">
                    Files
                    <button type="button" aria-label="Close files" onClick={() => setDrawer(false)} className="flex size-44 cursor-pointer items-center justify-center text-white/55 transition-colors hover:text-white">
                      <IconClose className="shrink-0 size-14" />
                    </button>
                  </div>
                  <p className="text-caption-10 shrink-0 px-16 pt-14 font-mono tracking-wide text-white/40 uppercase lg:hidden">This is the actual repo.</p>
                  <nav aria-label="File explorer" className="flex min-h-0 flex-1 flex-col justify-between gap-16">
                    <div className="min-h-0 flex-1 scrollbar-thin overflow-auto py-12">
                      <ul className="w-max min-w-full">
                        {root.children.map((c) => (
                          <TreeItem key={c.name} node={c} path={`${rootPath}/${c.name}`} depth={0} openSet={openSet} toggle={toggle} current={current} select={select} />
                        ))}
                      </ul>
                    </div>
                  </nav>
                </aside>
                <button type="button" aria-label="Resize file explorer" onPointerDown={drag('x')} className="group relative hidden w-3 shrink-0 cursor-col-resize touch-none outline-none lg:block">
                  <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 transition-colors bg-white/10 group-hover:bg-white/30" />
                </button>

                <div className="flex min-w-0 flex-1 flex-col">
                  {/* mobile tabs */}
                  <div className="scrollbar-invisible relative flex shrink-0 overflow-x-auto border-b border-white/10 lg:hidden">
                    {tabs.map((t) => {
                      const act = t === current;
                      const nm = t.split('/').pop();
                      return (
                        <div key={t} data-active={act} className={`relative flex h-40 shrink-0 items-center border-r border-white/10 ${act ? 'bg-black-deep/30 text-white' : 'text-white/45'}`}>
                          <button type="button" aria-current={act || undefined} onClick={() => setCurrent(t)} className="text-caption-10 h-full cursor-pointer pr-4 pl-14 font-mono tracking-wide whitespace-nowrap uppercase">{nm}</button>
                          <button type="button" aria-label={`Close ${nm}`} onClick={() => closeTab(t)} className="flex h-full w-36 cursor-pointer items-center justify-center text-white/35 transition-colors hover:text-white">
                            <IconClose className="shrink-0 size-14" />
                          </button>
                          {act && <span aria-hidden="true" className="absolute inset-x-0 -bottom-px h-2 bg-white" />}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex min-h-0 flex-1 flex-col">
                    <div className="text-caption-10 hidden shrink-0 border-b border-white/10 px-16 py-10 font-mono tracking-wide text-white/40 uppercase lg:block">{current ? current.slice(rootPath.length + 1) : 'No file open'}</div>
                    <div className="bg-black-deep/30 flex min-h-0 flex-1">
                      {/* gutter */}
                      <div className="hidden shrink-0 overflow-hidden border-r border-white/10 select-none lg:block">
                        <pre ref={gutterRef} aria-hidden="true" className="text-caption-10 pr-8 pl-12 text-right font-mono leading-relaxed whitespace-pre text-white/25" style={{ paddingTop: 16, paddingBottom: 16 }}>
                          {lines.map((_, i) => i + 1).join('\n')}
                        </pre>
                      </div>
                      {/* code */}
                      <div className="relative flex min-h-0 min-w-0 flex-1">
                        <pre ref={preRef} aria-hidden="true" className="text-caption-10 text-ghost-grey pointer-events-none absolute inset-0 z-0 overflow-hidden pr-16 pl-48 font-mono leading-relaxed wrap-break-word whitespace-pre-wrap [counter-reset:line] lg:pl-12 lg:wrap-normal lg:whitespace-pre" style={{ paddingTop: 16, paddingBottom: 16 }}>
                          {hl.map((tokens, i) => (
                            <span key={i} className={LINE}>
                              {tokens.map((t, j) => (t.c ? <span key={j} className={t.c}>{t.t}</span> : <span key={j}>{t.t}</span>))}
                            </span>
                          ))}
                        </pre>
                        <textarea
                          ref={taRef}
                          aria-label={`${fileName} contents`}
                          spellCheck={false}
                          autoCapitalize="off"
                          autoCorrect="off"
                          wrap="off"
                         
                          value={content}
                          onChange={(e) => { setEdits((m) => ({ ...m, [current]: e.target.value })); requestAnimationFrame(syncScroll); }}
                          onScroll={syncScroll}
                          className="text-caption-10 relative z-2 min-h-0 min-w-0 flex-1 resize-none scrollbar-thin overflow-x-hidden bg-transparent pr-16 pl-48 font-mono leading-relaxed wrap-break-word whitespace-pre-wrap text-transparent caret-white/80 outline-none lg:overflow-x-auto lg:pl-12 lg:wrap-normal lg:whitespace-pre"
                          style={{ paddingTop: 16, paddingBottom: 16 }}
                        />
                      </div>
                      {/* minimap */}
                      <div className="relative hidden w-64 shrink-0 overflow-hidden border-l border-white/10 sm:block">
                        <button type="button" aria-label="Scroll via minimap" onPointerDown={minimapClick} style={{ height: mmH }} className="relative block w-full cursor-pointer touch-none px-6 text-left outline-none">
                          {lines.map((l, i) => {
                            const indent = l.match(/^\s*/)![0].length;
                            return (
                              <div key={i} className="flex items-center" style={{ height: lineH }}>
                                <div className="rounded-full bg-white/20" style={{ marginLeft: indent * 0.5, width: Math.min(52, l.trim().length * 0.5), height: lineH - 1 }} />
                              </div>
                            );
                          })}
                          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 bg-white/10 ring-1 ring-white/15 ring-inset" style={{ transform: `translateY(${thumbY}px)`, height: thumbH }} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <button type="button" aria-label="Resize terminal" onPointerDown={drag('y')} className="group relative hidden h-3 shrink-0 cursor-row-resize touch-none outline-none lg:block">
                    <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 transition-colors bg-white/10 group-hover:bg-white/30" />
                  </button>

                  {/* ---------- Terminal ---------- */}
                  <div style={{ '--terminal-h': `${termH}px` } as React.CSSProperties} className={`h-[45%] min-h-0 shrink-0 flex-col border-t border-white/15 lg:h-(--terminal-h) lg:max-h-[70%] lg:border-t-0 ${termOpen ? 'hidden lg:flex' : 'hidden'}`}>
                    <section aria-label="Terminal" className="flex h-full min-h-0 flex-col" onClick={() => inputRef.current?.focus()}>
                      <div className="text-caption-10 flex h-40 shrink-0 items-center justify-between border-b border-white/10 pl-16 font-mono tracking-wide text-white/40 uppercase lg:h-auto lg:py-8 lg:pr-16">
                        Terminal
                        <button type="button" aria-label="Close terminal" onClick={() => setTermOpen(false)} className="flex size-40 cursor-pointer items-center justify-center text-white/40 transition-colors hover:text-white lg:hidden">
                          <IconClose className="shrink-0 size-14" />
                        </button>
                      </div>
                      <div ref={termRef} className="text-caption-10 min-h-0 flex-1 scrollbar-thin overflow-y-auto px-16 py-10 font-mono leading-relaxed">
                        <a aria-label="open-hub: open the hub" className="group block wrap-break-word whitespace-pre-wrap text-white/80 no-underline" href="/hub">
                          <span className="text-white/40 select-none">{prompt}</span>
                          <span className="text-[#d4af37] group-hover:underline">open-hub</span>
                          <span className="text-white/40 select-none">{'   # free · bring your own OpenRouter account'}</span>
                        </a>
                        {termLines.map((l, i) =>
                          l.kind === 'cmd' ? (
                            <div key={i} className="wrap-break-word whitespace-pre-wrap text-white/80"><span className="text-white/40 select-none">{prompt}</span>{l.text}</div>
                          ) : (
                            <div key={i} className="wrap-break-word whitespace-pre-wrap text-white/55">{l.text}</div>
                          ),
                        )}
                        <form className="flex items-center text-white/80" onSubmit={(e) => { e.preventDefault(); const v = inputRef.current!.value; inputRef.current!.value = ''; run(v); }}>
                          <span className="text-white/40 select-none">{`~/${rootPath} >`}&nbsp;</span>
                          <input ref={inputRef} type="text" aria-label="Terminal input" spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" placeholder="try: git, ls, tree, agents, cat README.md" className="text-ui-20 lg:text-caption-10 min-w-0 flex-1 bg-transparent font-mono caret-current ring-0 outline-none placeholder:text-white/25 focus:ring-0 focus:outline-none focus-visible:ring-0 focus-visible:outline-none" />
                        </form>
                      </div>
                      <div className="scrollbar-invisible flex shrink-0 gap-8 overflow-x-auto border-t border-white/10 px-16 py-10 lg:hidden">
                        {['agents', 'git', 'cat README.md', 'help'].map((c) => (
                          <button key={c} type="button" onClick={() => run(c)} className="rounded-4 text-caption-10 h-36 shrink-0 cursor-pointer bg-white/6 px-12 font-mono whitespace-nowrap text-white/70 transition-colors active:bg-white/15 active:text-white">{c}</button>
                        ))}
                      </div>
                    </section>
                  </div>
                </div>
                <button type="button" aria-label="Resize file explorer and terminal" tabIndex={-1} onPointerDown={drag('xy')} style={{ left: sidebarW, bottom: termOpen ? termH : 0 }} className="absolute z-2 hidden size-5 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize touch-none outline-none lg:block" />

                {/* ---------- Quick open (Ctrl K) ---------- */}
                {search !== null && (
                  <div className="absolute inset-x-0 top-0 z-5 flex justify-center p-16" onKeyDown={(e) => e.key === 'Escape' && setSearch(null)}>
                    <div className="rounded-4 w-full max-w-480 bg-black-deep text-caption-10 font-mono uppercase ring-1 ring-white/15 shadow-2xl">
                      <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && searchResults[0]) { select(searchResults[0].path); setSearch(null); } }} placeholder="Search files by name" className="w-full border-b border-white/10 bg-transparent px-12 py-10 text-white outline-none placeholder:text-white/30" />
                      <ul className="max-h-280 overflow-auto py-4">
                        {searchResults.map((r) => (
                          <li key={r.path}>
                            <button type="button" onClick={() => { select(r.path); setSearch(null); }} className="flex w-full items-center gap-8 px-12 py-6 text-left text-white/60 hover:bg-white/6 hover:text-white">
                              <FileIcon name={r.node.name} />
                              <span>{r.node.name}</span>
                              <span className="truncate text-white/25">{r.path.slice(rootPath.length + 1)}</span>
                            </button>
                          </li>
                        ))}
                        {!searchResults.length && <li className="px-12 py-6 text-white/30">No files</li>}
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              {/* ---------- Status bar ---------- */}
              <div className="flex h-28 shrink-0 items-center justify-between gap-12 border-white/10 border-t px-16 font-mono text-caption-10 text-white/40 uppercase tracking-wide">
                <div className="flex min-w-0 items-center gap-10">
                  <span className="flex shrink-0 items-center gap-5"><span aria-hidden="true" className="text-white/30">⎇</span>main</span>
                  <span className="hidden h-10 w-px shrink-0 bg-white/10 sm:block" />
                  <span className="flex min-w-0 items-center gap-6">
                    <span aria-hidden="true" className="size-6 shrink-0 rounded-full animate-pulse bg-[#d4af37] motion-reduce:animate-none" />
                    <span className="truncate">The hub source</span>
                  </span>
                </div>
                <button type="button" title="Show the history" aria-label="Show the history in the terminal" onClick={() => { setTermOpen(true); run('git log --graph'); }} className="rounded-4 flex shrink-0 cursor-pointer items-center gap-6 px-6 py-3 leading-none tracking-wide uppercase transition-colors hover:bg-white/10 hover:text-white">
                  <IconCommits className="size-[1.05em] shrink-0 text-white/30" />
                  <span className="leading-none">{files.length} files</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
