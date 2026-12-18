'use client';
import { useRef, useState } from 'react';
import { runAgent, runsToday, type Agent } from '@/lib/hub';
import { useAI } from '@/lib/ai';
import { NeedAI } from '@/components/hub/need-ai';

/** A task box that runs one agent and streams its answer. */
export function RunBox({ agent, runKey, origin }: {
  agent: Pick<Agent, 'name' | 'job' | 'style' | 'tone' | 'length' | 'tier' | 'limit'>;
  runKey: string;
  origin?: { c: string; aid: string };
}) {
  const ai = useAI();
  const [task, setTask] = useState('');
  const [out, setOut] = useState('');
  const [meta, setMeta] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const ctl = useRef<AbortController | null>(null);
  const limit = agent.limit > 0 ? agent.limit : 50;

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task.trim() || busy) return;
    setBusy(true); setOut(''); setErr(''); setMeta('');
    ctl.current = new AbortController();
    try {
      const r = await runAgent(agent, task.trim(), { key: runKey, origin, onText: setOut, signal: ctl.current.signal });
      setOut(r.text + (r.truncated ? '\n\n[cut off at the length limit]' : ''));
      setMeta(`${r.label} · run ${runsToday(runKey)} of ${limit} today`);
    } catch (e2) {
      const x = e2 as Error;
      if (x.name !== 'AbortError') setErr(x.message);
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={run} className="hub-stack" style={{ marginTop: 12 }}>
      <NeedAI what="run agents" />
      <textarea aria-label={`Task for ${agent.name}`} placeholder={`Give ${agent.name} a task…`} value={task} onChange={(e) => setTask(e.target.value)} style={{ minHeight: 72 }} />
      <div className="hub-row">
        {busy ? <button type="button" className="hub-btn" onClick={() => ctl.current?.abort()}>Stop</button>
          : <button type="submit" className="hub-btn fill" disabled={!task.trim() || !ai.key}>Run</button>}
        <span className="hub-faint">{meta || `${runsToday(runKey)} of ${limit} runs used today`}</span>
      </div>
      {err && <div className="hub-note bad" style={{ margin: 0 }}>{err}</div>}
      {(out || busy) && <div className="hub-out" data-empty="Thinking…">{out}</div>}
    </form>
  );
}
