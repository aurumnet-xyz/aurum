/* ============================================================
 * Odometer label — rolling glyph columns driven by the CSS var
 * --odometer-progress (set to 1 on hover by the parent's classes).
 * ============================================================ */
const ROW = { height: '1em', lineHeight: '1em' } as const;

const POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/** Deterministic glyph columns for a label: each column is char + 4 filler glyphs + char. */
function makeGlyphs(text: string): string {
  let seed = 0;
  for (const c of text) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const next = () => ((seed = (seed * 1103515245 + 12345) >>> 0), POOL[seed % POOL.length]);
  return [...text].map((c) => (c === ' ' ? ' ' : c + next() + next() + next() + next() + c)).join('|');
}

export function Odometer({ text, glyphs, step = 28, duration = 520 }: { text: string; glyphs?: string; step?: number; duration?: number }) {
  const cols = (glyphs ?? makeGlyphs(text)).split('|');
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="flex items-center">
        {cols.map((g, i) =>
          g === ' ' ? (
            <span key={i} aria-hidden="true" className="inline-block" style={ROW}>
              {'\u00a0'}
            </span>
          ) : (
            <span key={i} aria-hidden="true" className="relative inline-block overflow-hidden align-baseline" style={ROW}>
              <span className="invisible">{g[0]}</span>
              <span
                className="absolute inset-x-0 top-0 flex flex-col motion-safe:transition-transform"
                style={{
                  transform: `translateY(calc(var(--odometer-progress, 0) * -${g.length - 1}em))`,
                  transitionDuration: `${duration}ms`,
                  transitionDelay: `calc(var(--odometer-progress, 0) * ${i * step}ms)`,
                  transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
                }}
              >
                {[...g].map((c, j) => (
                  <span key={j} data-odometer-glyph={c} className="block" style={ROW} />
                ))}
              </span>
            </span>
          ),
        )}
      </span>
    </>
  );
}
