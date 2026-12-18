// Quantum wallet scanner: checks whether an EVM address's public key is already public.
//
// An address is a hash of a public key, so a quantum computer cannot attack it while the key
// stays hidden. The key becomes public the first time the address signs a transaction: anyone
// can recover it from the signature. From then on, a large enough quantum computer (Shor's
// algorithm) could derive the private key from it. The same key controls the address on every
// EVM chain, so one signed transaction anywhere exposes it everywhere.
//
// The engine runs in the browser against public RPCs: per chain it reads the nonce (how many
// transactions the address has signed), the balance (what is at stake) and the code (contract,
// EIP-7702 delegation or plain key). When the key is exposed it also tries to prove it: it
// fetches one sent transaction from Blockscout, recovers the public key from its signature and
// checks that the key hashes back to the scanned address.
import { createPublicClient, http, formatEther, getAddress, isAddress, keccak256, recoverPublicKey, serializeTransaction, type Chain, type Hex, type TransactionSerializable } from 'viem';
import { publicKeyToAddress } from 'viem/accounts';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';
import { robinhood, EXPLORER } from '@/lib/chain-config';

export type ChainId = 'robinhood' | 'ethereum' | 'base' | 'arbitrum' | 'optimism';
type Net = { id: ChainId; name: string; chain: Chain; rpc: string; blockscout: string };

export const NETS: Net[] = [
  { id: 'robinhood', name: 'Robinhood Chain', chain: robinhood, rpc: robinhood.rpcUrls.default.http[0], blockscout: EXPLORER },
  { id: 'ethereum', name: 'Ethereum', chain: mainnet, rpc: 'https://ethereum-rpc.publicnode.com', blockscout: 'https://eth.blockscout.com' },
  { id: 'base', name: 'Base', chain: base, rpc: 'https://mainnet.base.org', blockscout: 'https://base.blockscout.com' },
  { id: 'arbitrum', name: 'Arbitrum One', chain: arbitrum, rpc: 'https://arb1.arbitrum.io/rpc', blockscout: 'https://arbitrum.blockscout.com' },
  { id: 'optimism', name: 'OP Mainnet', chain: optimism, rpc: 'https://mainnet.optimism.io', blockscout: 'https://optimism.blockscout.com' },
];

/** What the code at the address says about who signs for it. */
export type Kind = 'key' | 'delegated' | 'contract';
export type ChainStatus = 'exposed' | 'hidden' | 'contract' | 'error';

export type ChainResult = {
  id: ChainId;
  name: string;
  explorer: string;
  status: ChainStatus;
  nonce: number | null;
  balance: string | null; // ETH, formatted
  balanceWei: bigint;
  kind: Kind | null;
  reads: string[]; // the raw reads, as proof lines
  error?: string;
};

export type Verdict = 'exposed' | 'not_exposed' | 'smart_account' | 'unknown';

export type Proof = {
  chain: string;
  tx: Hex;
  txUrl: string;
  publicKey: Hex; // uncompressed, 0x04…
};

export type ScanResult = {
  address: `0x${string}`;
  verdict: Verdict;
  risk: 'high' | 'medium' | 'low' | 'none' | 'unknown';
  exposedOn: string[];
  totalEth: string;
  chains: ChainResult[];
  proof: Proof | null;
  scannedAt: string;
};

const clients = new Map<ChainId, ReturnType<typeof createPublicClient>>();
const clientFor = (n: Net) => {
  let c = clients.get(n.id);
  if (!c) { c = createPublicClient({ chain: n.chain, transport: http(n.rpc, { timeout: 12_000, retryCount: 1 }) }); clients.set(n.id, c); }
  return c;
};

const kindOf = (code: Hex | undefined): Kind => {
  if (!code || code === '0x') return 'key';
  if (code.toLowerCase().startsWith('0xef0100') && code.length === 48) return 'delegated'; // EIP-7702: 0xef0100 ‖ 20-byte target
  return 'contract';
};

async function scanChain(n: Net, address: `0x${string}`): Promise<ChainResult> {
  const c = clientFor(n);
  const base = { id: n.id, name: n.name, explorer: `${n.blockscout}/address/${address}` };
  try {
    const [nonce, bal, code] = await Promise.all([
      c.getTransactionCount({ address }),
      c.getBalance({ address }),
      c.getCode({ address }),
    ]);
    const kind = kindOf(code);
    const reads = [
      `eth_getTransactionCount → ${nonce}`,
      `eth_getBalance → ${formatEther(bal)} ETH`,
      `eth_getCode → ${!code || code === '0x' ? '0x (no code)' : kind === 'delegated' ? `EIP-7702 delegation to ${'0x' + code.slice(8)}` : `${(code.length - 2) / 2} bytes`}`,
    ];
    // a plain contract has no key of its own; a delegated EOA still has its key, and the
    // delegation itself was signed with it, so the key is public
    const status: ChainStatus = kind === 'contract' ? 'contract' : kind === 'delegated' || nonce > 0 ? 'exposed' : 'hidden';
    return { ...base, status, nonce, balance: formatEther(bal), balanceWei: bal, kind, reads };
  } catch (e) {
    return { ...base, status: 'error', nonce: null, balance: null, balanceWei: BigInt(0), kind: null, reads: [], error: (e as Error).message.split('\n')[0].slice(0, 140) };
  }
}

/** Recovers the public key from one transaction the address sent, and checks it hashes back to the address. */
async function proveExposure(n: Net, address: `0x${string}`): Promise<Proof | null> {
  try {
    const r = await fetch(`${n.blockscout}/api/v2/addresses/${address}/transactions?filter=from`, { headers: { accept: 'application/json' } });
    if (!r.ok) return null;
    const items = ((await r.json()).items || []) as { hash: Hex }[];
    const c = clientFor(n);
    for (const it of items.slice(0, 5)) {
      const tx = await c.getTransaction({ hash: it.hash });
      const t = tx as typeof tx & { authorizationList?: unknown };
      let unsigned: TransactionSerializable;
      const common = { to: tx.to ?? undefined, nonce: tx.nonce, gas: tx.gas, value: tx.value, data: tx.input };
      if (tx.type === 'legacy') {
        const v = Number(tx.v);
        unsigned = { ...common, type: 'legacy', gasPrice: tx.gasPrice, ...(v === 27 || v === 28 ? {} : { chainId: n.chain.id }) };
      } else if (tx.type === 'eip2930') {
        unsigned = { ...common, type: 'eip2930', chainId: n.chain.id, gasPrice: tx.gasPrice, accessList: tx.accessList };
      } else if (tx.type === 'eip1559') {
        unsigned = { ...common, type: 'eip1559', chainId: n.chain.id, maxFeePerGas: tx.maxFeePerGas, maxPriorityFeePerGas: tx.maxPriorityFeePerGas, accessList: tx.accessList };
      } else if (tx.type === 'eip7702' && t.authorizationList) {
        unsigned = { ...common, type: 'eip7702', chainId: n.chain.id, maxFeePerGas: tx.maxFeePerGas, maxPriorityFeePerGas: tx.maxPriorityFeePerGas, accessList: tx.accessList, authorizationList: t.authorizationList } as TransactionSerializable;
      } else continue; // blob and chain-specific system transactions: try the next one
      const hash = keccak256(serializeTransaction(unsigned));
      const yParity = tx.yParity ?? (Number(tx.v) % 2 === 0 ? 1 : 0);
      const publicKey = await recoverPublicKey({ hash, signature: { r: tx.r, s: tx.s, yParity } });
      if (publicKeyToAddress(publicKey).toLowerCase() === address.toLowerCase()) {
        return { chain: n.name, tx: it.hash, txUrl: `${n.blockscout}/tx/${it.hash}`, publicKey };
      }
    }
  } catch { /* explorer unavailable or rate limited: the verdict stands without a proof */ }
  return null;
}

export function parseAddress(input: string): `0x${string}` | null {
  const s = input.trim();
  if (!isAddress(s, { strict: false })) return null;
  return getAddress(s);
}

export async function scanAddress(address: `0x${string}`, onChain?: (r: ChainResult) => void): Promise<ScanResult> {
  const chains = await Promise.all(NETS.map((n) => scanChain(n, address).then((r) => { onChain?.(r); return r; })));
  const ok = chains.filter((c) => c.status !== 'error');
  const exposed = chains.filter((c) => c.status === 'exposed');
  const total = chains.reduce((s, c) => s + c.balanceWei, BigInt(0));
  const totalEth = formatEther(total);

  let verdict: Verdict;
  if (!ok.length) verdict = 'unknown';
  else if (exposed.length) verdict = 'exposed';
  else if (ok.some((c) => c.status === 'contract')) verdict = 'smart_account';
  else verdict = 'not_exposed';

  const eth = Number(totalEth);
  const risk: ScanResult['risk'] =
    verdict === 'unknown' ? 'unknown'
    : verdict === 'exposed' ? (eth >= 0.05 ? 'high' : 'medium')
    : verdict === 'smart_account' ? 'low'
    : 'none';

  let proof: Proof | null = null;
  for (const c of exposed) {
    if (c.kind !== 'key' && c.kind !== 'delegated') continue;
    proof = await proveExposure(NETS.find((n) => n.id === c.id)!, address);
    if (proof) break;
  }

  return { address, verdict, risk, exposedOn: exposed.map((c) => c.name), totalEth, chains, proof, scannedAt: new Date().toISOString() };
}
