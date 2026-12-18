# Hub

Pages under `/hub`. The local AI gateway is a separate project: source at https://github.com/aurumnet-xyz/aurum-gateway, package `aurum-gateway` on npm.
Rename everything at once in `lib/brand.ts`.

| Page | What it does | Needs |
|---|---|---|
| `/hub` | Overview | — |
| `/hub/chat` | Chat with Claude or a free model, streamed | the visitor connects OpenRouter |
| `/hub/agents` | Launch, save, run, edit and publish agents; creator profile | OpenRouter to run; wallet sign-in to publish |
| `/hub/network` | Directory of published agents, run any of them, who is online | same |
| `/hub/points` | Points leaderboard, Groves (start, join, leave) | wallet sign-in to write |
| `/hub/prices` | Every OpenRouter model with prices, search and sort | nothing (server, cached 1 hour) |
| `/hub/chain` | Robinhood Chain blocks, gas, TPS, USDG supply and transfers | nothing (server, cached a few minutes) |
| `/hub/wallet` | ETH and USDG (and your token) of a browser wallet | a browser wallet |
| `/hub/quantum` | Quantum exposure scan for any address, across five EVM chains | nothing (server reads public RPCs) |
| `/hub/gateway` | How to install and use the open-source AI gateway locally | — |

## How AI works

There is no AI server. Visitors click **Connect AI**, sign in at openrouter.ai and approve a key for this site
(OAuth with PKCE). The key lives in their tab for a day, capped at $5. Claude Haiku / Sonnet / Opus by the agent's
thinking power, or a free model. See `lib/ai.ts`.

## The network database

The network (published agents, runs, Groves, saved agents, who is online) lives on this site's own server: one
SQLite file, `aurum.db` in `AURUM_DATA_DIR` (live: `/opt/aurum/data`, in development `./.data`). No outside
database service. Wallet sign-in is Sign-In with Ethereum, checked by the server (`/api/net/session`), with a
30-day httpOnly cookie signed with `NET_SECRET`. Live changes and "online now" come over one server-sent event
stream (`/api/net/live`). Every write rule (only your own documents, unique handles and Grove names, 64 KB per
document, 100 saved agents) is checked in `lib/net-db.ts`.

Backup: copy `/opt/aurum/data/aurum.db` (for a consistent copy while it runs: `sqlite3 aurum.db ".backup out.db"`).

Optional: `NEXT_PUBLIC_TOKEN_ADDRESS` shows your own ERC-20 on Robinhood Chain.

## Files

- `lib/brand.ts`: name and hub navigation
- `lib/ai.ts`: OpenRouter connect and streaming
- `lib/net.ts`: the network client in the browser: documents, wallet sign-in, presence
- `lib/net-db.ts`, `lib/net-auth.ts`, `app/api/net/*`: the database, sign-in and API on the server
- `lib/hub.ts`: agents, run limits, points, Groves, React hooks
- `lib/market.ts`, `lib/chain.ts`, `lib/chain-config.ts`: server data
- `components/hub/*`, `app/hub/*`: UI, styles in `app/hub/hub.css` (scoped under `.hub`)

Code adapted from the MIT-licensed Sporelink repositories; see `THIRD_PARTY_NOTICES.md`.
