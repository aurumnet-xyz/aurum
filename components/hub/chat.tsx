'use client';
import { useRef, useState } from 'react';
import { sample, modelLabel, useAI, TIERS, type Msg, type Tier } from '@/lib/ai';
import { NeedAI } from '@/components/hub/need-ai';

type Line = Msg & { label?: string; error?: boolean };

export function Chat() {
  const ai = useAI();
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState('');
  const [tier, setTier] = useState<Tier>('default');
  const [busy, setBusy] = useState(false);
  const stop = useRef<AbortController | null>(null);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || busy) return;
    const history: Msg[] = [...lines.filter((l) => !l.error).map(({ role, content }) => ({ role, content })), { role: 'user', content: q }];
    setLines([...lines, { role: 'user', content: q }, { role: 'assistant', content: '' }]);
    setInput(''); setBusy(true);
    const ctl = new AbortController(); stop.current = ctl;
    const put = (patch: Partial<Line>) => setLines((ls) => { const c = ls.slice(); c[c.length - 1] = { ...c[c.length - 1], ...patch }; return c; });
    try {
      const r = await sample(history.slice(-20), { tier, signal: ctl.signal, onText: (t) => put({ content: t }) });
      put({ content: r.text + (r.truncated ? '\n\n[cut off at the length limit]' : ''), label: r.label });
    } catch (err) {
      const e2 = err as Error & { text?: string };
      if (e2.name === 'AbortError') put({ label: 'stopped' });
      else put({ content: (e2.text ? `${e2.text}\n\n` : '') + e2.message, error: true });
    } finally { setBusy(false); stop.current = null; }
  };

  return (
    <div className="hub-stack">
      <NeedAI what="chat" />
      <div className="hub-card hub-chat" aria-live="polite">
        {lines.length === 0 && <p className="hub-faint" style={{ margin: 'auto' }}>Your conversation shows here.</p>}
        {lines.map((l, i) => (
          <div key={i} className={`hub-msg ${l.role}`} style={l.error ? { borderColor: 'var(--hub-bad)' } : undefined}>
            {l.content || (busy && i === lines.length - 1 ? '…' : '')}
            {l.label && <small>{l.label}</small>}
          </div>
        ))}
      </div>
      <form onSubmit={send} className="hub-stack">
        <textarea
          aria-label="Message" placeholder="Ask anything…" value={input} onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); (e.currentTarget.form as HTMLFormElement).requestSubmit(); } }}
        />
        <div className="hub-row" style={{ justifyContent: 'space-between' }}>
          <div className="hub-row">
            {ai.mode === 'claude' && (
              <div className="hub-seg" role="group" aria-label="Thinking power">
                {(Object.keys(TIERS) as Tier[]).map((t) => (
                  <button key={t} type="button" aria-pressed={tier === t} onClick={() => setTier(t)}>{TIERS[t].human}</button>
                ))}
              </div>
            )}
            <span className="hub-faint">{modelLabel(ai, tier)}</span>
          </div>
          <div className="hub-row">
            {lines.length > 0 && !busy && <button type="button" className="hub-btn sm" onClick={() => setLines([])}>Clear</button>}
            {busy ? <button type="button" className="hub-btn" onClick={() => stop.current?.abort()}>Stop</button>
              : <button type="submit" className="hub-btn fill" disabled={!input.trim() || !ai.key}>Send</button>}
          </div>
        </div>
      </form>
    </div>
  );
}
