'use client';
import { useEffect, useRef, useState } from 'react';
import { NETS, parseAddress, scanAddress, type ChainResult, type ScanResult, type Verdict } from '@/lib/quantum-scan';
import { ethereum } from '@/lib/net';
import { toast } from '@/components/hub/toast';

const STATES: { v: Verdict; label: string }[] = [
  { v: 'not_exposed', label: 'Not exposed' },
  { v: 'smart_account', label: 'Smart account' },
  { v: 'exposed', label: 'Exposed' },
];

const HEAD: Record<Verdict, { title: string; body: string }> = {
  exposed: {
    title: 'The public key of this address is public.',
    body: 'This address has signed at least one transaction, so anyone can recover its public key from that signature. Today that is safe: classical computers cannot turn a public key into a private key. A large enough quantum computer running Shor’s algorithm could. The same key controls this address on every EVM chain.',
  },
  not_exposed: {
    title: 'No on-chain signature found. The key is still hidden.',
    body: 'This address has never sent a transaction on the chains checked, so only the hash of its public key is known. A quantum computer would have nothing to work from here. Off-chain signatures (signing in to a site, permits, signed messages) are not visible to this scan and also reveal the key.',
  },
  smart_account: {
    title: 'This is a contract, not a key.',
    body: 'A smart account has no private key of its own. Its safety depends on the keys that are allowed to sign for it: scan those owner or signer addresses too.',
  },
  unknown: {
    title: 'The chains could not be read.',
    body: 'Every RPC failed or timed out. Check your connection and scan again.',
  },
};

const NEXT: Record<Verdict, string[]> = {
  exposed: [
    'Keep long-term savings in an address that has never signed anything, and only receive into it.',
    'Move funds you rarely touch to a fresh address before quantum hardware gets close; one transaction out is the only exposure.',
    'Consider a smart account whose signers you can rotate, so the key can be swapped for a post-quantum one later.',
  ],
  not_exposed: [
    'Use this address only to receive. The first transaction you send from it will expose the key.',
    'Avoid signing messages or permits with it, since those reveal the key too.',
  ],
  smart_account: [
    'Scan every owner or signer address of this account.',
    'Prefer accounts that let you replace their signers without moving funds.',
  ],
  unknown: ['Try again in a minute, or check another address.'],
};

const RISK: Record<ScanResult['risk'], string> = {
  high: 'High: key is public and the address holds value',
  medium: 'Medium: key is public, little value held',
  low: 'Low: depends on the account’s signers',
  none: 'None found on-chain',
  unknown: 'Unknown',
};

const fmtEth = (s: string | null) => {
  if (s == null) return '—';
  const n = Number(s);
  return n === 0 ? '0' : n.toLocaleString('en-US', { maximumFractionDigits: n < 1 ? 6 : 4 });
};

const statusLabel = (c: ChainResult) =>
  c.status === 'error' ? 'Could not read'
  : c.status === 'contract' ? 'Contract'
  : c.status === 'exposed' ? (c.kind === 'delegated' ? 'Exposed (EIP-7702)' : 'Exposed')
  : 'Hidden';

export function QuantumScanner() {
  const [input, setInput] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [partial, setPartial] = useState<ChainResult[]>([]);
  const [res, setRes] = useState<ScanResult | null>(null);
  const run = useRef(0);

  const scan = async (raw: string) => {
    const a = parseAddress(raw);
    if (!a) { setErr('Enter a valid 0x address (42 characters).'); return; }
    const id = ++run.current;
    setErr(''); setBusy(true); setRes(null); setPartial([]);
    try {
      const r = await scanAddress(a, (c) => { if (run.current === id) setPartial((p) => [...p, c]); });
      if (run.current !== id) return;
      setRes(r);
      const url = new URL(window.location.href); url.searchParams.set('a', a); window.history.replaceState(null, '', url);
    } finally { if (run.current === id) setBusy(false); }
  };

  // a shared link (?a=0x…) scans on arrival; the work starts after the effect, not inside it
  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get('a');
    if (!a) return;
    let live = true;
    queueMicrotask(() => { if (live) { setInput(a); void scan(a); } });
    return () => { live = false; };
  }, []);

  const useWallet = async () => {
    const eth = ethereum();
    if (!eth) { toast('No wallet found in this browser.'); return; }
    try {
      const a = ((await eth.request({ method: 'eth_requestAccounts' })) as string[])[0];
      if (a) { setInput(a); void scan(a); }
    } catch { toast('The wallet did not share an address.'); }
  };

  const rows = res?.chains ?? NETS.map((n) => partial.find((p) => p.id === n.id) ?? null);
  const head = res ? HEAD[res.verdict] : null;

  return (
    <div className="hub-stack">
      <form className="hub-card hub-stack" onSubmit={(e) => { e.preventDefault(); void scan(input); }}>
        <label className="hub-field">
          Wallet address
          <input
            type="text" inputMode="text" autoComplete="off" spellCheck={false} placeholder="0x4b2f…e91a"
            value={input} aria-invalid={!!err} aria-describedby={err ? 'qs-err' : undefined}
            onChange={(e) => { setInput(e.target.value); if (err) setErr(''); }}
          />
        </label>
        {err && <p id="qs-err" className="hub-qs-err">{err}</p>}
        <div className="hub-row">
          <button type="submit" className="hub-btn fill" disabled={busy}>{busy ? 'Scanning…' : 'Scan address'}</button>
          <button type="button" className="hub-btn" onClick={useWallet} disabled={busy}>Use my wallet</button>
          <span className="hub-faint">Read-only. No connection needed, nothing is signed or stored.</span>
        </div>
      </form>

      {(busy || res) && (
        <div className="hub-cols">
          <div className="hub-card hub-stack">
            <div className="hub-eyebrow" style={{ margin: 0 }}>Verdict</div>
            <div className="hub-qs-meter" role="img" aria-label={res ? `Verdict: ${STATES.find((s) => s.v === res.verdict)?.label ?? 'Unknown'}` : 'Scanning'}>
              {STATES.map((s) => (
                <span key={s.v} className="hub-qs-seg" data-v={s.v} data-on={res?.verdict === s.v ? '' : undefined}>{s.label}</span>
              ))}
            </div>
            {!res && <p className="hub-faint" style={{ margin: 0 }}>Reading {NETS.length} chains…</p>}
            {head && (
              <>
                <h2 style={{ margin: 0 }}>{head.title}</h2>
                <p className="hub-muted" style={{ margin: 0 }}>{head.body}</p>
                <div className="hub-stats" style={{ margin: 0 }}>
                  <div className="hub-stat"><b>{res!.exposedOn.length}/{res!.chains.length}</b><span>chains with a signature</span></div>
                  <div className="hub-stat"><b>{fmtEth(res!.totalEth)}</b><span>ETH held across chains</span></div>
                </div>
                <p style={{ margin: 0 }}><span className="hub-tag accent">Risk</span> <span className="hub-muted">{RISK[res!.risk]}</span></p>
              </>
            )}
          </div>

          <div className="hub-card hub-stack">
            <div className="hub-eyebrow" style={{ margin: 0 }}>What to do next</div>
            {res ? (
              <ul className="hub-list">{NEXT[res.verdict].map((t) => <li key={t}>{t}</li>)}</ul>
            ) : <div className="hub-qs-skel" />}
          </div>
        </div>
      )}

      {(busy || res) && (
        <div className="hub-card hub-stack">
          <h3 style={{ margin: 0 }}>Per chain</h3>
          <div className="hub-table-wrap">
            <table>
              <thead><tr><th>Chain</th><th className="num">Transactions sent</th><th className="num">Balance (ETH)</th><th>Signer</th><th>Key</th></tr></thead>
              <tbody>
                {NETS.map((n, i) => {
                  const c = rows[i];
                  return (
                    <tr key={n.id}>
                      <td>{c ? <a className="hub-link" href={c.explorer} target="_blank" rel="noopener noreferrer">{n.name}</a> : n.name}</td>
                      <td className="num">{c?.nonce ?? (c ? '—' : '…')}</td>
                      <td className="num">{c ? fmtEth(c.balance) : '…'}</td>
                      <td>{c?.kind === 'key' ? 'Private key' : c?.kind === 'delegated' ? 'Key + delegation' : c?.kind === 'contract' ? 'Contract code' : c ? '—' : '…'}</td>
                      <td>{c ? <span className="hub-qs-dot" data-s={c.status}>{statusLabel(c)}</span> : <span className="hub-faint">reading</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {res && (
            <details>
              <summary className="hub-faint" style={{ cursor: 'pointer' }}>Raw reads</summary>
              <pre style={{ marginTop: 10 }}>{res.chains.map((c) => `# ${c.name}\n${c.reads.length ? c.reads.join('\n') : `error: ${c.error ?? 'no response'}`}`).join('\n\n')}</pre>
            </details>
          )}
        </div>
      )}

      {res?.proof && (
        <div className="hub-card hub-stack">
          <h3 style={{ margin: 0 }}>Proof: the public key, recovered from a signature</h3>
          <p className="hub-muted" style={{ margin: 0 }}>
            Recovered in your browser from <a className="hub-link" href={res.proof.txUrl} target="_blank" rel="noopener noreferrer">a transaction on {res.proof.chain}</a>. It hashes back to {res.address.slice(0, 8)}…{res.address.slice(-6)}, so this is the key that controls the address.
          </p>
          <pre className="hub-qs-key">{res.proof.publicKey}</pre>
          <div><button type="button" className="hub-btn sm" onClick={() => { void navigator.clipboard.writeText(res.proof!.publicKey); toast('Public key copied.'); }}>Copy public key</button></div>
        </div>
      )}
      {res && res.verdict === 'exposed' && !res.proof && (
        <p className="hub-faint">The explorer did not return a transaction to recover the key from, so no proof is shown. The verdict comes from the transaction count.</p>
      )}
    </div>
  );
}
