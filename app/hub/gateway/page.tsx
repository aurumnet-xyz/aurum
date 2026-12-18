import { BRAND } from '@/lib/brand';

export const metadata = { title: 'AI gateway' };

const REPO = BRAND.gatewayRepo;

export default function GatewayPage() {
  return (
    <>
      <h1>Your own AI router</h1>
      <p className="hub-lede">One endpoint on your computer, OpenAI- and Anthropic-compatible, for every model on OpenRouter. Each tool gets its own local key with a daily budget, and every request is logged on your machine.</p>
      <div className="hub-note">
        This page uses the open-source <a className="hub-link" href={REPO} target="_blank" rel="noopener noreferrer">Aurum Gateway</a> (MIT license, one file, no dependencies, Node.js 18+). It runs on your computer, not on this website.
        {' '}Source code on <a className="hub-link" href={REPO} target="_blank" rel="noopener noreferrer">GitHub</a>, package on <a className="hub-link" href={BRAND.gatewayNpm} target="_blank" rel="noopener noreferrer">npm</a>.
      </div>

      <div className="hub-cols">
        <div className="hub-stack">
          <div className="hub-card">
            <h2>Install</h2>
            <pre>{`npm install -g ${BRAND.gatewayPackage}`}</pre>
            <h2>Start</h2>
            <pre>{`aurum login            # paste your OpenRouter key
aurum keys add my-agent --budget 2 --route price
aurum start            # http://127.0.0.1:8377`}</pre>
            <h2>Use it</h2>
            <div className="hub-table-wrap">
              <table>
                <thead><tr><th>Format</th><th>Base URL</th></tr></thead>
                <tbody>
                  <tr><td>OpenAI</td><td><code>http://127.0.0.1:8377/v1</code></td></tr>
                  <tr><td>Anthropic</td><td><code>http://127.0.0.1:8377</code></td></tr>
                </tbody>
              </table>
            </div>
            <p className="hub-faint" style={{ marginTop: 10 }}>The API key is the local <code>au-…</code> key from <code>keys add</code>. Model names are OpenRouter model IDs; see <a className="hub-link" href="/hub/prices">model prices</a>.</p>
          </div>
        </div>
        <div className="hub-stack">
          <div className="hub-card">
            <h3>Keys and budgets</h3>
            <ul className="hub-muted" style={{ paddingLeft: 18, margin: 0, fontSize: 14 }}>
              <li><code>--budget 2</code>: at most $2 per UTC day, then HTTP 402.</li>
              <li><code>--route price | speed | latency</code>: how a provider is chosen.</li>
              <li><code>--private</code>: only providers that keep no data.</li>
              <li><code>--models a,b</code>: limit a key to some models.</li>
            </ul>
          </div>
          <div className="hub-card">
            <h3>With your tools</h3>
            <pre style={{ marginBottom: 0 }}>{`aurum claude --model anthropic/claude-sonnet-5.5
aurum codex -m openai/gpt-6.2-sol`}</pre>
          </div>
          <div className="hub-card">
            <h3>Your data stays with you</h3>
            <p className="hub-muted" style={{ margin: 0, fontSize: 14 }}>Config and the usage log live in <code>~/.aurum</code>. Nothing is sent anywhere except the request itself, to OpenRouter, with your own key.</p>
          </div>
        </div>
      </div>
    </>
  );
}
