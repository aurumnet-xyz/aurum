import type { MetadataRoute } from 'next';

const BASE = 'https://aurumnet.xyz';
const PATHS = [
  '', '/hub', '/hub/chat', '/hub/agents', '/hub/network', '/hub/points', '/hub/prices', '/hub/chain', '/hub/wallet', '/hub/quantum', '/hub/gateway',
  '/blog', '/blog/is-your-wallet-quantum-safe-scan-any-address', '/blog/introducing-aurum-open-ai-agent-network', '/blog/connect-ai-without-an-ai-server',
  '/blog/points-and-groves-why-points-are-not-a-token', '/blog/run-a-local-ai-gateway-per-app-keys-budgets',
  '/roadmap', '/legal/privacy-policy', '/legal/terms-of-service',
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((p) => ({ url: BASE + p, changeFrequency: p.startsWith('/hub/') ? 'hourly' : 'weekly', priority: p === '' ? 1 : p === '/hub' ? 0.9 : 0.6 }));
}
