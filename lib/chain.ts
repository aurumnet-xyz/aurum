// Robinhood Chain and USDG figures, read from the public RPC on the server. Cached for a few minutes.
import { cacheLife } from 'next/cache';
import { createPublicClient, http, formatUnits, parseAbiItem } from 'viem';
import { robinhood, USDG, ERC20_ABI } from '@/lib/chain-config';
import { BRAND } from '@/lib/brand';

export type ChainStats = {
  fetched: string;
  block: number;
  blockTime: number;
  gasGwei: number;
  avgBlockSec: number;
  tps: number;
  recent: { n: number; t: number; tx: number }[];
  usdg: { supply: number; transfers: number; volume: number; spanSec: number };
  token: { address: string; name: string; symbol: string; supply: number } | null;
} | null;

const TRANSFER = parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 value)');

export async function getChainStats(): Promise<ChainStats> {
  'use cache';
  cacheLife({ stale: 15, revalidate: 15, expire: 120 });
  try {
    const c = createPublicClient({ chain: robinhood, transport: http(undefined, { timeout: 15_000 }) });
    const [head, gas, supply] = await Promise.all([
      c.getBlockNumber(),
      c.getGasPrice(),
      c.readContract({ address: USDG.address, abi: ERC20_ABI, functionName: 'totalSupply' }),
    ]);
    // the last 30 blocks: time, transaction count
    const nums = Array.from({ length: 30 }, (_, i) => head - BigInt(i));
    const blocks = await Promise.all(nums.map((n) => c.getBlock({ blockNumber: n })));
    const recent = blocks.map((b) => ({ n: Number(b.number), t: Number(b.timestamp), tx: b.transactions.length }));
    const span = Math.max(1, recent[0].t - recent[recent.length - 1].t);
    const txs = recent.slice(0, -1).reduce((s, b) => s + b.tx, 0);

    // USDG transfers over the last ~2000 blocks (a few minutes on this chain)
    let transfers = 0, volume = 0, spanSec = 0;
    try {
      const from = head - BigInt(2000);
      const logs = await c.getLogs({ address: USDG.address, event: TRANSFER, fromBlock: from, toBlock: head });
      transfers = logs.length;
      volume = logs.reduce((s, l) => s + Number(formatUnits(l.args.value ?? BigInt(0), USDG.decimals)), 0);
      const fb = await c.getBlock({ blockNumber: from });
      spanSec = Number(blocks[0].timestamp - fb.timestamp);
    } catch { /* the RPC may limit log ranges: skip the transfer figures */ }

    let token: NonNullable<ChainStats>['token'] = null;
    if (/^0x[0-9a-fA-F]{40}$/.test(BRAND.tokenAddress)) {
      try {
        const a = BRAND.tokenAddress as `0x${string}`;
        const [name, symbol, dec, ts] = await Promise.all([
          c.readContract({ address: a, abi: ERC20_ABI, functionName: 'name' }),
          c.readContract({ address: a, abi: ERC20_ABI, functionName: 'symbol' }),
          c.readContract({ address: a, abi: ERC20_ABI, functionName: 'decimals' }),
          c.readContract({ address: a, abi: ERC20_ABI, functionName: 'totalSupply' }),
        ]);
        token = { address: a, name, symbol, supply: Number(formatUnits(ts, dec)) };
      } catch { /* not a token on this chain */ }
    }

    return {
      fetched: new Date().toISOString(),
      block: Number(head),
      blockTime: recent[0].t,
      gasGwei: Number(gas) / 1e9,
      avgBlockSec: span / (recent.length - 1),
      tps: txs / span,
      recent,
      usdg: { supply: Number(formatUnits(supply, USDG.decimals)), transfers, volume, spanSec },
      token,
    };
  } catch {
    return null;
  }
}

export const big = (n: number) => (n >= 1e9 ? `${+(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${+(n / 1e3).toFixed(1)}K` : Math.round(n).toLocaleString('en-US'));
