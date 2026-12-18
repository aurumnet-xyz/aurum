import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import S00Article from '@/components/pages/blog-points-and-groves-why-points-are-not-a-token/S00Article';
import S01Seam from '@/components/pages/blog-points-and-groves-why-points-are-not-a-token/S01Seam';
import S02Div from '@/components/pages/blog-points-and-groves-why-points-are-not-a-token/S02Div';
import S03Div from '@/components/pages/blog-points-and-groves-why-points-are-not-a-token/S03Div';

export const metadata: Metadata = {
  title: { absolute: "Points and Groves: How Aurum Credits Creators, and Why Points Are Not a Token" },
  description: "Creators on Aurum earn one point per other person, per agent, per UTC day. Groves add up their members' points. Points are not money, not a token and cannot be transferred.",
  keywords: ["points","Groves","creators","leaderboard","AI agents"],
  authors: [{ name: 'Aurum team' }],
  alternates: { canonical: '/blog/points-and-groves-why-points-are-not-a-token' },
  openGraph: { type: 'article', title: "Points and Groves: How Aurum Credits Creators, and Why Points Are Not a Token", description: "Creators on Aurum earn one point per other person, per agent, per UTC day. Groves add up their members' points. Points are not money, not a token and cannot be transferred.", url: '/blog/points-and-groves-why-points-are-not-a-token', publishedTime: '2026-12-05', authors: ['Aurum team'], tags: ["points","Groves","creators","leaderboard","AI agents"] },
};

export default function Page() {
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: "{\"@context\":\"https://schema.org\",\"@graph\":[{\"@type\":\"BlogPosting\",\"@id\":\"https://aurumnet.xyz/blog/points-and-groves-why-points-are-not-a-token#article\",\"url\":\"https://aurumnet.xyz/blog/points-and-groves-why-points-are-not-a-token\",\"mainEntityOfPage\":\"https://aurumnet.xyz/blog/points-and-groves-why-points-are-not-a-token\",\"headline\":\"Points and Groves: How Aurum Credits Creators, and Why Points Are Not a Token\",\"description\":\"Creators on Aurum earn one point per other person, per agent, per UTC day. Groves add up their members' points. Points are not money, not a token and cannot be transferred.\",\"datePublished\":\"2026-12-05\",\"dateModified\":\"2026-12-05\",\"inLanguage\":\"en\",\"keywords\":\"points, Groves, creators, leaderboard, AI agents\",\"wordCount\":758,\"author\":{\"@type\":\"Organization\",\"name\":\"Aurum team\",\"url\":\"https://aurumnet.xyz\"},\"publisher\":{\"@id\":\"https://aurumnet.xyz/#organization\"},\"isPartOf\":{\"@id\":\"https://aurumnet.xyz/blog#webpage\"}},{\"@type\":\"FAQPage\",\"@id\":\"https://aurumnet.xyz/blog/points-and-groves-why-points-are-not-a-token#faq\",\"mainEntity\":[{\"@type\":\"Question\",\"name\":\"How do I earn my first point?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Publish an agent from the Agents page, then share the Network page with someone. When they run your agent, you earn a point for that day.\"}},{\"@type\":\"Question\",\"name\":\"What happens to my points if I delete an agent?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Points are counted only for agents that still exist, so deleting an agent removes the points it earned from your total.\"}},{\"@type\":\"Question\",\"name\":\"Can points be turned into a token later?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"No. Points are not money, not a token and not transferable, and that is part of the design.\"}}]}]}" }} />
      <S00Article />
      <S01Seam />
      <S02Div />
      <S03Div />
    </SiteShell>
  );
}
