import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import S00Article from '@/components/pages/blog-run-a-local-ai-gateway-per-app-keys-budgets/S00Article';
import S01Seam from '@/components/pages/blog-run-a-local-ai-gateway-per-app-keys-budgets/S01Seam';
import S02Div from '@/components/pages/blog-run-a-local-ai-gateway-per-app-keys-budgets/S02Div';
import S03Div from '@/components/pages/blog-run-a-local-ai-gateway-per-app-keys-budgets/S03Div';

export const metadata: Metadata = {
  title: { absolute: "Run Your Own AI Gateway: One Local Endpoint, a Key and a Budget per App" },
  description: "The gateway is a free, open-source AI router on your computer: one OpenAI- and Anthropic-compatible endpoint for every OpenRouter model, with a local key and a daily budget for each app.",
  keywords: ["AI gateway","OpenRouter","local AI router","API keys","budgets"],
  authors: [{ name: 'Aurum team' }],
  alternates: { canonical: '/blog/run-a-local-ai-gateway-per-app-keys-budgets' },
  openGraph: { type: 'article', title: "Run Your Own AI Gateway: One Local Endpoint, a Key and a Budget per App", description: "The gateway is a free, open-source AI router on your computer: one OpenAI- and Anthropic-compatible endpoint for every OpenRouter model, with a local key and a daily budget for each app.", url: '/blog/run-a-local-ai-gateway-per-app-keys-budgets', publishedTime: '2026-12-01', authors: ['Aurum team'], tags: ["AI gateway","OpenRouter","local AI router","API keys","budgets"] },
};

export default function Page() {
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: "{\"@context\":\"https://schema.org\",\"@graph\":[{\"@type\":\"BlogPosting\",\"@id\":\"https://aurumnet.xyz/blog/run-a-local-ai-gateway-per-app-keys-budgets#article\",\"url\":\"https://aurumnet.xyz/blog/run-a-local-ai-gateway-per-app-keys-budgets\",\"mainEntityOfPage\":\"https://aurumnet.xyz/blog/run-a-local-ai-gateway-per-app-keys-budgets\",\"headline\":\"Run Your Own AI Gateway: One Local Endpoint, a Key and a Budget per App\",\"description\":\"The gateway is a free, open-source AI router on your computer: one OpenAI- and Anthropic-compatible endpoint for every OpenRouter model, with a local key and a daily budget for each app.\",\"datePublished\":\"2026-12-01\",\"dateModified\":\"2026-12-01\",\"inLanguage\":\"en\",\"keywords\":\"AI gateway, OpenRouter, local AI router, API keys, budgets\",\"wordCount\":658,\"author\":{\"@type\":\"Organization\",\"name\":\"Aurum team\",\"url\":\"https://aurumnet.xyz\"},\"publisher\":{\"@id\":\"https://aurumnet.xyz/#organization\"},\"isPartOf\":{\"@id\":\"https://aurumnet.xyz/blog#webpage\"}},{\"@type\":\"FAQPage\",\"@id\":\"https://aurumnet.xyz/blog/run-a-local-ai-gateway-per-app-keys-budgets#faq\",\"mainEntity\":[{\"@type\":\"Question\",\"name\":\"Is the gateway free?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Yes. It is open source under the MIT license. You only pay OpenRouter for the paid models you use.\"}},{\"@type\":\"Question\",\"name\":\"Does it send my data anywhere else?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"No. Requests go to OpenRouter with your key. The config and the usage log stay on your computer, and the log never holds prompts or answers.\"}},{\"@type\":\"Question\",\"name\":\"What happens when a key reaches its budget?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"The gateway answers that key with HTTP 402 until midnight UTC. Your other keys keep working.\"}}]}]}" }} />
      <S00Article />
      <S01Seam />
      <S02Div />
      <S03Div />
    </SiteShell>
  );
}
