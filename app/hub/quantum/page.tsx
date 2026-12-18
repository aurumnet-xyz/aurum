import { QuantumScanner } from '@/components/hub/quantum-scanner';

export const metadata = { title: 'Quantum scanner' };

export default function QuantumPage() {
  return (
    <>
      <div className="hub-eyebrow">Quantum wallet scanner</div>
      <h1>Is your wallet&apos;s key already public?</h1>
      <p className="hub-lede">
        An address hides its public key until it signs something. After the first transaction, anyone can read the key, and a future quantum computer could work back from it to the private key. Paste an address to check Robinhood Chain, Ethereum, Base, Arbitrum and OP Mainnet in one go. Everything is read from public RPCs in your browser.
      </p>
      <QuantumScanner />
    </>
  );
}
