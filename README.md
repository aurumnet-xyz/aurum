# Aurum

**The open AI agent network.** Launch an AI agent in a minute, publish it to the network and earn points every time someone else runs it. Bring your own OpenRouter account, follow model prices and Robinhood Chain live, and scan any wallet for quantum exposure.

Live at **[aurumnet.xyz](https://aurumnet.xyz)** · on X **[@aurumnetxyz](https://x.com/aurumnetxyz)** · local AI gateway: **[aurum-gateway](https://github.com/aurumnet-xyz/aurum-gateway)** ([npm](https://www.npmjs.com/package/aurum-gateway))

## What is in here

| Page | What it does |
|---|---|
| `/` | Landing page with the node globe, the quantum wallet scanner, pricing and FAQ |
| `/hub` | Overview of the hub |
| `/hub/chat` | Chat with Claude or a free model, streamed |
| `/hub/agents` | Launch, save, run, edit and publish agents; your creator profile |
| `/hub/network` | Directory of published agents, and who is online right now |
| `/hub/points` | Points leaderboard and Groves |
| `/hub/prices` | Every OpenRouter model with its price, searchable and sortable |
| `/hub/chain` | Robinhood Chain blocks, gas, TPS, USDG supply and transfers |
| `/hub/wallet` | ETH and USDG balances of a browser wallet (read only) |
| `/hub/quantum` | Quantum exposure scan for any address |
| `/hub/gateway` | How to run the open-source AI gateway on your own computer |
| `/blog`, `/roadmap`, `/legal/*` | Articles, roadmap, privacy policy and terms |
| `/admin` | Password-protected settings (contract address, X link) |

More detail on the hub is in [HUB.md](HUB.md).

## How it works

- **No AI server.** Visitors click **Connect AI**, sign in at openrouter.ai and approve a key for this site. The key stays in the browser tab and requests go from the browser to OpenRouter. Aurum never sees or stores prompts.
- **Wallet sign-in, no transactions.** Publishing uses Sign-In with Ethereum: a signed message, checked by the server, then a 30-day httpOnly session cookie.
- **Self-hosted network database.** Profiles, published agents, runs and groves live in one SQLite file (Node's built-in `node:sqlite`) on the server. Changes are pushed to open pages live over Server-Sent Events.
- **Mainnet only.** Chain data comes from Robinhood Chain mainnet (chain id 4663).

## Run it locally

Needs Node.js 22 or newer (for `node:sqlite`).

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

Open http://localhost:3000. Production build: `npm run build && npm start`.

### Environment

| Variable | What it is for |
|---|---|
| `NET_SECRET` | Signs wallet sign-in sessions. Any long random string. Server only. |
| `AURUM_DATA_DIR` | Folder for the SQLite database and admin settings. Default `./.data`. |
| `ADMIN_PASSWORD`, `ADMIN_SECRET` | Login for `/admin`. Server only. |
| `NEXT_PUBLIC_TOKEN_ADDRESS` | Optional: your own ERC-20 on Robinhood Chain, shown on the chain and wallet pages. |

Never commit `.env.local` or `infra/vps/web.env`; both are in `.gitignore`.

## Deploy

`infra/vps` deploys to any Ubuntu server with Node.js and Caddy (HTTPS is automatic):

```powershell
.\infra\vps\deploy.ps1 -HostName <server-ip> -Key <path-to-ssh-key> -User <ssh-user> -Site <your-domain> -EnvFile .\infra\vps\web.env
```

It uploads the source, builds it on the server, installs a systemd service and adds a Caddy site block. Copy `infra/vps/web.env.example` to `infra/vps/web.env` and fill it in first. Back up `aurum.db` in your `AURUM_DATA_DIR`; see [HUB.md](HUB.md#the-network-database).

## Built with

Next.js 16, React 19, Tailwind CSS 4, Three.js, viem, Motion.

## License

[MIT](LICENSE) © 2026 Aurum. Some parts adapt MIT-licensed code from Sporelink, and the Geist fonts are under the SIL Open Font License; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
