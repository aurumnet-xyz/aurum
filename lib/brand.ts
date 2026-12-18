// One place for the hub's name. Change these values to rebrand every new page at once.
export const BRAND = {
  name: 'Aurum',
  // shown to OpenRouter as the app that asked for a key, and used as the SIWE statement
  appTitle: 'Aurum Hub',
  // optional: your own ERC-20 on Robinhood Chain, shown on /hub/wallet and /hub/chain when set
  // the local AI gateway: its npm package, its source on GitHub and its page on npm
  gatewayPackage: 'aurum-gateway',
  gatewayRepo: 'https://github.com/aurumnet-xyz/aurum-gateway',
  gatewayNpm: 'https://www.npmjs.com/package/aurum-gateway',
  // the public source code
  githubRepo: "https://github.com/aurumnet-xyz/aurum",
  tokenAddress: (process.env.NEXT_PUBLIC_TOKEN_ADDRESS || '') as string,
};

export const HUB_NAV = [
  { href: '/hub', label: 'Overview' },
  { href: '/hub/chat', label: 'Chat' },
  { href: '/hub/agents', label: 'Agents' },
  { href: '/hub/network', label: 'Network' },
  { href: '/hub/points', label: 'Points & Groves' },
  { href: '/hub/prices', label: 'Model prices' },
  { href: '/hub/chain', label: 'Chain' },
  { href: '/hub/wallet', label: 'Wallet' },
  { href: '/hub/quantum', label: 'Quantum scan' },
  { href: '/hub/gateway', label: 'Gateway' },
] as const;
