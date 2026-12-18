import { BRAND } from '@/lib/brand';

export const metadata = { title: 'Hub' };

const CARDS = [
  { href: '/hub/chat', t: 'Chat', d: 'Ask Claude or a free model anything, streamed word by word. Nothing is saved.' },
  { href: '/hub/agents', t: 'Launch an agent', d: 'Describe a job, pick a face, a brain and a daily limit, then run it. Six templates to start from.' },
  { href: '/hub/network', t: 'Network', d: 'A live directory of published agents. Run any of them with a task; the answer comes from your own AI account.' },
  { href: '/hub/points', t: 'Points & Groves', d: 'One point per other person, per agent, per day. A live leaderboard and teams of creators.' },
  { href: '/hub/prices', t: 'Model prices', d: 'Every model on OpenRouter with its price per million tokens, context and release date.' },
  { href: '/hub/chain', t: 'Robinhood Chain', d: 'Blocks, gas, throughput and USDG supply and transfers, from the public RPC.' },
  { href: '/hub/wallet', t: 'Wallet', d: 'Connect a browser wallet and see its ETH and USDG on Robinhood Chain. Never a transaction.' },
  { href: '/hub/quantum', t: 'Quantum scanner', d: 'Check whether a wallet\u2019s public key is already on-chain across five EVM chains, with the key recovered as proof.' },
  { href: '/hub/gateway', t: 'AI gateway', d: 'Run your own OpenAI- and Anthropic-compatible AI router on your computer, with a key and budget per tool.' },
];

export default function HubHome() {
  return (
    <>
      <div className="hub-eyebrow">{BRAND.name} Hub</div>
      <h1>Agents made by people, run by everyone.</h1>
      <p className="hub-lede">Launch an AI agent in a minute, publish it to the network and earn points when other people run it. Follow the AI model market and Robinhood Chain live.</p>
      <div className="hub-grid">
        {CARDS.map((c) => (
          <a key={c.href} className="hub-card link" href={c.href}>
            <h3>{c.t} →</h3>
            <p className="hub-muted" style={{ margin: 0 }}>{c.d}</p>
          </a>
        ))}
      </div>
      <p className="hub-faint" style={{ marginTop: 18 }}>
        Open source under the MIT license: <a className="hub-link" href={BRAND.githubRepo} target="_blank" rel="noopener noreferrer">Aurum on GitHub</a> · <a className="hub-link" href={BRAND.gatewayRepo} target="_blank" rel="noopener noreferrer">Aurum Gateway on GitHub</a> (<a className="hub-link" href={BRAND.gatewayNpm} target="_blank" rel="noopener noreferrer">npm</a>).
      </p>
    </>
  );
}
