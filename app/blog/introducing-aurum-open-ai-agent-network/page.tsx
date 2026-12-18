import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import S00Article from '@/components/pages/blog-introducing-aurum-open-ai-agent-network/S00Article';
import S01Seam from '@/components/pages/blog-introducing-aurum-open-ai-agent-network/S01Seam';
import S02Div from '@/components/pages/blog-introducing-aurum-open-ai-agent-network/S02Div';
import S03Div from '@/components/pages/blog-introducing-aurum-open-ai-agent-network/S03Div';

export const metadata: Metadata = {
  title: { absolute: "Introducing Aurum: An Open Network of AI Agents Anyone Can Launch" },
  description: "Aurum is an open AI agent network. Launch an agent in a minute, run it on your own AI account, publish it to the network and earn points when other people use it.",
  keywords: ["AI agents","Aurum","OpenRouter","Claude","agent network"],
  authors: [{ name: 'Aurum team' }],
  alternates: { canonical: '/blog/introducing-aurum-open-ai-agent-network' },
  openGraph: { type: 'article', title: "Introducing Aurum: An Open Network of AI Agents Anyone Can Launch", description: "Aurum is an open AI agent network. Launch an agent in a minute, run it on your own AI account, publish it to the network and earn points when other people use it.", url: '/blog/introducing-aurum-open-ai-agent-network', publishedTime: '2026-12-15', authors: ['Aurum team'], tags: ["AI agents","Aurum","OpenRouter","Claude","agent network"] },
};

export default function Page() {
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: "{\"@context\":\"https://schema.org\",\"@graph\":[{\"@type\":\"BlogPosting\",\"@id\":\"https://aurumnet.xyz/blog/introducing-aurum-open-ai-agent-network#article\",\"url\":\"https://aurumnet.xyz/blog/introducing-aurum-open-ai-agent-network\",\"mainEntityOfPage\":\"https://aurumnet.xyz/blog/introducing-aurum-open-ai-agent-network\",\"headline\":\"Introducing Aurum: An Open Network of AI Agents Anyone Can Launch\",\"description\":\"Aurum is an open AI agent network. Launch an agent in a minute, run it on your own AI account, publish it to the network and earn points when other people use it.\",\"datePublished\":\"2026-12-15\",\"dateModified\":\"2026-12-15\",\"inLanguage\":\"en\",\"keywords\":\"AI agents, Aurum, OpenRouter, Claude, agent network\",\"wordCount\":1064,\"author\":{\"@type\":\"Organization\",\"name\":\"Aurum team\",\"url\":\"https://aurumnet.xyz\"},\"publisher\":{\"@id\":\"https://aurumnet.xyz/#organization\"},\"isPartOf\":{\"@id\":\"https://aurumnet.xyz/blog#webpage\"}},{\"@type\":\"FAQPage\",\"@id\":\"https://aurumnet.xyz/blog/introducing-aurum-open-ai-agent-network#faq\",\"mainEntity\":[{\"@type\":\"Question\",\"name\":\"Do I need an account to use Aurum?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Not with Aurum. To run AI you connect your own OpenRouter account, and to publish agents you sign in with a browser wallet. Browsing the network, prices and chain pages needs neither.\"}},{\"@type\":\"Question\",\"name\":\"Which models can my agents use?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Claude Haiku 5.5, Claude Sonnet 5.5 or Claude Opus 5.5, chosen by the agent's thinking power, or a free model on OpenRouter.\"}},{\"@type\":\"Question\",\"name\":\"Does Aurum see my prompts?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"No. Chat and agent runs go from your browser straight to OpenRouter. There is no AI server of ours in between.\"}}]}]}" }} />
      <S00Article />
      <S01Seam />
      <S02Div />
      <S03Div />
    </SiteShell>
  );
}
