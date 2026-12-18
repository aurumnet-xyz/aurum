'use client';
// "AI on this site": connect OpenRouter and choose Claude or a free model.
import { useEffect, useRef, useState } from 'react';
import { connect, disconnect, pickFree, setMode, useAI } from '@/lib/ai';
import { BRAND } from '@/lib/brand';
import { toast } from '@/components/hub/toast';

export function AIDialogButton({ children, className = 'hub-pill' }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const ai = useAI();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { if (open) pickFree().catch(() => {}); }, [open]);
  const show = () => { setOpen(true); ref.current?.showModal(); };
  return (
    <>
      <button type="button" className={className} style={{ cursor: 'pointer' }} onClick={show}>{children}</button>
      <dialog ref={ref} className="hub-dialog" aria-labelledby="ai-title" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
        <div className="in">
          <div className="hub-row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <h2 id="ai-title" style={{ margin: 0 }}>AI on this site</h2>
            <button type="button" className="hub-btn sm" onClick={() => ref.current?.close()} aria-label="Close">✕</button>
          </div>
          <p className="hub-muted">Chat and agents on {BRAND.name} run through your own OpenRouter account. This site has no AI server and never sees your messages or your key.</p>
          <p className="hub-row"><span className={`hub-dot ${ai.key ? 'on' : ''}`} /> {ai.key ? `Connected · key …${ai.key.slice(-4)}` : 'Not connected'}</p>
          <fieldset style={{ border: '1px solid var(--hub-line)', borderRadius: 8, padding: '10px 14px', margin: '0 0 14px' }}>
            <legend className="hub-faint" style={{ padding: '0 6px' }}>Model</legend>
            {(['claude', 'free'] as const).map((m) => (
              <label key={m} style={{ display: 'flex', gap: 10, padding: '6px 0', cursor: 'pointer' }}>
                <input type="radio" name="ai-model" checked={ai.mode === m} onChange={() => setMode(m)} />
                <span>
                  <b>{m === 'claude' ? 'Claude' : 'Free model'}</b><br />
                  <small className="hub-muted">
                    {m === 'claude' ? 'Haiku 5.5, Sonnet 5.5 or Opus 5.5, by the agent’s thinking power. Paid from your OpenRouter credit.' : `${ai.free ? ai.free.name : 'A free model on OpenRouter'}. Costs nothing, within OpenRouter’s free limits.`}
                  </small>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="hub-row">
            {!ai.key ? (
              <button type="button" className="hub-btn fill" disabled={busy} onClick={() => { setBusy(true); connect().catch(() => { setBusy(false); toast('Could not start the OpenRouter sign-in.'); }); }}>Connect OpenRouter</button>
            ) : (
              <button type="button" className="hub-btn" onClick={() => { disconnect(); toast('OpenRouter disconnected from this tab.'); }}>Disconnect</button>
            )}
          </div>
          <p className="hub-faint" style={{ marginTop: 14 }}>You sign in at openrouter.ai and approve a key for this site. It is kept only in this browser tab, expires after a day and can spend at most $5 unless you change that when you approve it. Free models need an OpenRouter account but no credit.</p>
        </div>
      </dialog>
    </>
  );
}
