import { Suspense } from 'react';
import { getMarket, usd } from '@/lib/market';
import { PriceTable } from '@/components/hub/price-table';

export const metadata = { title: 'AI model prices' };

async function Market() {
  const m = await getMarket();
  if (!m) return <div className="hub-note bad">OpenRouter’s model list could not be reached just now. Refresh the page in a minute.</div>;
  const paid = m.models.filter((x) => x.outM > 0).map((x) => x.outM).sort((a, b) => a - b);
  const median = paid[paid.length >> 1] || 0;
  return (
    <>
      <div className="hub-stats">
        <div className="hub-stat"><b>{m.models.length}</b><span>models</span></div>
        <div className="hub-stat"><b>{m.labs}</b><span>labs</span></div>
        <div className="hub-stat"><b>{m.freeCount}</b><span>free to use</span></div>
        <div className="hub-stat"><b>{usd(median)}</b><span>median output price / 1M tokens</span></div>
      </div>
      <PriceTable models={m.models} />
      <p className="hub-faint" style={{ marginTop: 12 }}>
        Source: <a className="hub-link" href="https://openrouter.ai/models" target="_blank" rel="noopener noreferrer">OpenRouter public API</a>, read {m.fetched.slice(0, 16).replace('T', ' ')} UTC and refreshed every 10 minutes. Prices are OpenRouter’s list prices per million tokens.
      </p>
    </>
  );
}

export default function PricesPage() {
  return (
    <>
      <h1>AI model prices</h1>
      <p className="hub-lede">Every model on the market, side by side: price per million tokens in and out, context length and release date.</p>
      <Suspense fallback={<p className="hub-faint">Loading the market…</p>}>
        <Market />
      </Suspense>
    </>
  );
}
