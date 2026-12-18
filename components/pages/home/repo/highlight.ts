/* ============================================================
 * Tiny line-based highlighter using the IDE palette:
 *   #9fb6d6  headings / keywords      #d4af37  code, strings
 *   white/35 bullets / punctuation    white/40 comments
 *   white/90 emphasis                 white/75 keys / props
 * ============================================================ */
export type Tok = { t: string; c?: string };

const BLUE = 'text-[#9fb6d6]';
const SAND = 'text-[#d4af37]';
const DIM = 'text-white/35';
const COMMENT = 'text-white/40';
const STRONG = 'text-white/90';
const KEY = 'text-white/75';

const KEYWORDS = /\b(import|export|from|const|let|var|function|return|if|else|for|while|type|interface|extends|implements|new|async|await|default|class|switch|case|break|throw|try|catch|finally|as|in|of|typeof|keyof|null|undefined|true|false)\b/;

function md(line: string): Tok[] {
  if (/^#{1,6}\s/.test(line)) return [{ t: line, c: BLUE }];
  if (/^```/.test(line)) return [{ t: line, c: DIM }];
  const out: Tok[] = [];
  let rest = line;
  const bullet = rest.match(/^(\s*)([-*]|\d+\.)(\s)/);
  if (bullet) { if (bullet[1]) out.push({ t: bullet[1] }); out.push({ t: bullet[2], c: DIM }); rest = rest.slice(bullet[1].length + bullet[2].length); }
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)]+\))/g;
  let i = 0, m: RegExpExecArray | null;
  while ((m = re.exec(rest))) {
    if (m.index > i) out.push({ t: rest.slice(i, m.index) });
    out.push({ t: m[0], c: m[1] ? SAND : m[2] ? STRONG : KEY });
    i = m.index + m[0].length;
  }
  if (i < rest.length) out.push({ t: rest.slice(i) });
  return out;
}

function code(line: string): Tok[] {
  const out: Tok[] = [];
  const re = /(\/\/.*$|^\s*\*.*$|\/\*.*?\*\/|#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|([{}()[\];,.:<>=+\-*/!?&|]+)/g;
  let i = 0, m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    if (m.index > i) out.push({ t: line.slice(i, m.index) });
    const [tok] = m;
    if (m[1]) out.push({ t: tok, c: COMMENT });
    else if (m[2]) out.push({ t: tok, c: SAND });
    else if (m[3]) out.push({ t: tok, c: SAND });
    else if (m[4]) out.push({ t: tok, c: KEYWORDS.test(tok) && tok.match(KEYWORDS)![0] === tok ? BLUE : undefined });
    else out.push({ t: tok, c: DIM });
    i = m.index + tok.length;
  }
  if (i < line.length) out.push({ t: line.slice(i) });
  return out;
}

function json(line: string): Tok[] {
  const out: Tok[] = [];
  const re = /("(?:[^"\\]|\\.)*")(\s*:)?|(\b-?\d+(?:\.\d+)?\b|\btrue\b|\bfalse\b|\bnull\b)|([{}[\],:])|(\/\/.*$)/g;
  let i = 0, m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    if (m.index > i) out.push({ t: line.slice(i, m.index) });
    if (m[1]) { out.push({ t: m[1], c: m[2] ? KEY : SAND }); if (m[2]) out.push({ t: m[2], c: DIM }); }
    else if (m[3]) out.push({ t: m[3], c: BLUE });
    else if (m[4]) out.push({ t: m[4], c: DIM });
    else out.push({ t: m[0], c: COMMENT });
    i = m.index + m[0].length;
  }
  if (i < line.length) out.push({ t: line.slice(i) });
  return out;
}

function yaml(line: string): Tok[] {
  if (/^\s*#/.test(line)) return [{ t: line, c: COMMENT }];
  const m = line.match(/^(\s*-?\s*)([\w.-]+)(:)(.*)$/);
  if (m) return [{ t: m[1] }, { t: m[2], c: KEY }, { t: m[3], c: DIM }, { t: m[4], c: m[4].trim() ? SAND : undefined }];
  return [{ t: line }];
}

export function highlight(content: string, name: string): Tok[][] {
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  const fn = ext === 'md' || ext === 'mdx' ? md : ext === 'json' || ext === 'jsonc' ? json : ['yml', 'yaml', 'toml', 'example', 'gitignore', 'npmrc', 'nvmrc', 'grit'].includes(ext) || name.startsWith('.') ? yaml : code;
  return content.split('\n').map((l) => (l ? fn(l) : []));
}
