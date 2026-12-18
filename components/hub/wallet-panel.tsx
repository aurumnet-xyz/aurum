'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPublicClient, http, formatUnits, isAddress } from 'viem';
import { robinhood, USDG, ERC20_ABI, EXPLORER } from '@/lib/chain-config';
import { BRAND } from '@/lib/brand';
import { ethereum, shortAddr } from '@/lib/net';
import { useWho } from '@/lib/hub';
import { SignInButton } from '@/components/hub/hub-bar';

type Bal = { symbol: string; amount: string; href?: string };
const client = createPublicClient({ chain: robinhood, transport: http() });
const fmt = (v: bigint, d: number) => { const n = Number(formatUnits(v, d)); return n.toLocaleString('en-US', { maximumFractionDigits: n < 1 ? 6 : 2 }); };
const noop = () => () => {};

async function readBalances(a: string): Promise<Bal[]> {
  const owner = a as `0x${string}`;
  const reads: Promise<Bal>[] = [
    client.getBalance({ address: owner }).then((v) => ({ symbol: 'ETH', amount: fmt(v, 18) })),
    client.readContract({ address: USDG.address, abi: ERC20_ABI, functionName: 'balanceOf', args: [owner] })
      .then((v) => ({ symbol: 'USDG', amount: fmt(v, USDG.decimals), href: `${EXPLORER}/token/${USDG.address}` })),
  ];
  if (isAddress(BRAND.tokenAddress)) {
    const t = BRAND.tokenAddress as `0x${string}`;
    reads.push(Promise.all([
      client.readContract({ address: t, abi: ERC20_ABI, functionName: 'balanceOf', args: [owner] }),
      client.readContract({ address: t, abi: ERC20_ABI, functionName: 'decimals' }),
      client.readContract({ address: t, abi: ERC20_ABI, functionName: 'symbol' }),
    ]).then(([v, d, s]) => ({ symbol: s, amount: fmt(v, d), href: `${EXPLORER}/token/${t}` })));
  }
  return Promise.all(reads);
}

export function WalletPanel() {
  const [who] = useWho();
  const [picked, setPicked] = useState<string | null>(null);
  const [connectErr, setConnectErr] = useState('');
  const [tick, setTick] = useState(0);
  const [res, setRes] = useState<{ key: string; bals: Bal[] | null; err: string } | null>(null);
  const hasWallet = useSyncExternalStore(noop, () => !!ethereum(), () => null);
  const addr = picked || who?.address || null;
  const key = `${addr}|${tick}`;

  useEffect(() => {
    // an account this site was already allowed to see, without a prompt
    ethereum()?.request({ method: 'eth_accounts' }).then((a) => { const x = ((a as string[]) || [])[0]; if (x) setPicked(x); }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!addr) return;
    let live = true;
    readBalances(addr).then(
      (bals) => { if (live) setRes({ key, bals, err: '' }); },
      () => { if (live) setRes({ key, bals: null, err: 'Could not read balances from the Robinhood Chain RPC. Try again in a minute.' }); },
    );
    return () => { live = false; };
  }, [addr, key]);
  const cur = res && res.key === key ? res : null;

  const connect = async () => {
    const eth = ethereum(); if (!eth) return;
    try { setConnectErr(''); setPicked(((await eth.request({ method: 'eth_requestAccounts' })) as string[])[0] || null); }
    catch { setConnectErr('The wallet did not connect.'); }
  };

  return (
    <div className="hub-cols">
      <div className="hub-card hub-stack">
        <h2>Balances on Robinhood Chain</h2>
        {hasWallet === false && <div className="hub-note warn" style={{ margin: 0 }}>No wallet found in this browser. Install one such as MetaMask or Rabby, then reload this page.</div>}
        {!addr && hasWallet && <div><button type="button" className="hub-btn fill" onClick={connect}>Connect wallet</button></div>}
        {connectErr && <div className="hub-note bad" style={{ margin: 0 }}>{connectErr}</div>}
        {addr && (
          <>
            <p className="hub-row" style={{ margin: 0 }}>
              <span className="hub-dot on" />
              <a className="hub-link" href={`${EXPLORER}/address/${addr}`} target="_blank" rel="noopener noreferrer">{shortAddr(addr)}</a>
              <button type="button" className="hub-btn sm" onClick={() => setTick((t) => t + 1)}>Refresh</button>
            </p>
            {cur?.err && <div className="hub-note bad" style={{ margin: 0 }}>{cur.err}</div>}
            {!cur && <p className="hub-faint">Reading balances…</p>}
            {cur?.bals && (
              <div className="hub-stats" style={{ marginBottom: 0 }}>
                {cur.bals.map((b) => <div key={b.symbol} className="hub-stat"><b>{b.amount}</b><span>{b.href ? <a className="hub-link" href={b.href} target="_blank" rel="noopener noreferrer">{b.symbol}</a> : b.symbol}</span></div>)}
              </div>
            )}
          </>
        )}
      </div>
      <div className="hub-card">
        <h2>Sign in to the network</h2>
        <p className="hub-muted">Your wallet is also how you sign in to publish agents and earn points. Signing in is a free signed message: it sends no transaction and costs nothing.</p>
        <SignInButton className="hub-btn fill" />
      </div>
    </div>
  );
}
