import { WalletPanel } from '@/components/hub/wallet-panel';

export const metadata = { title: 'Wallet' };

export default function WalletPage() {
  return (
    <>
      <h1>Wallet</h1>
      <p className="hub-lede">Connect a browser wallet to see its ETH and USDG on Robinhood Chain. Balances are read from the public RPC in your browser. Nothing here asks your wallet to send or approve anything.</p>
      <WalletPanel />
    </>
  );
}
