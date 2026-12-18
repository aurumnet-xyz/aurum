import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import S00Article from '@/components/pages/blog-connect-ai-without-an-ai-server/S00Article';
import S01Seam from '@/components/pages/blog-connect-ai-without-an-ai-server/S01Seam';
import S02Div from '@/components/pages/blog-connect-ai-without-an-ai-server/S02Div';
import S03Div from '@/components/pages/blog-connect-ai-without-an-ai-server/S03Div';

export const metadata: Metadata = {
  title: { absolute: "Connect AI Without an AI Server: How Aurum Uses OpenRouter Sign-In" },
  description: "Aurum has no AI server. Visitors connect their own OpenRouter account with OAuth PKCE and get a key that lives in their tab for a day, capped at $5. Free models included.",
  keywords: ["OpenRouter","OAuth","PKCE","AI keys","free models","privacy"],
  authors: [{ name: 'Aurum team' }],
  alternates: { canonical: '/blog/connect-ai-without-an-ai-server' },
  openGraph: { type: 'article', title: "Connect AI Without an AI Server: How Aurum Uses OpenRouter Sign-In", description: "Aurum has no AI server. Visitors connect their own OpenRouter account with OAuth PKCE and get a key that lives in their tab for a day, capped at $5. Free models included.", url: '/blog/connect-ai-without-an-ai-server', publishedTime: '2026-12-10', authors: ['Aurum team'], tags: ["OpenRouter","OAuth","PKCE","AI keys","free models","privacy"] },
};

export default function Page() {
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: "{\"@context\":\"https://schema.org\",\"@graph\":[{\"@type\":\"BlogPosting\",\"@id\":\"https://aurumnet.xyz/blog/connect-ai-without-an-ai-server#article\",\"url\":\"https://aurumnet.xyz/blog/connect-ai-without-an-ai-server\",\"mainEntityOfPage\":\"https://aurumnet.xyz/blog/connect-ai-without-an-ai-server\",\"headline\":\"Connect AI Without an AI Server: How Aurum Uses OpenRouter Sign-In\",\"description\":\"Aurum has no AI server. Visitors connect their own OpenRouter account with OAuth PKCE and get a key that lives in their tab for a day, capped at $5. Free models included.\",\"datePublished\":\"2026-12-10\",\"dateModified\":\"2026-12-10\",\"inLanguage\":\"en\",\"keywords\":\"OpenRouter, OAuth, PKCE, AI keys, free models, privacy\",\"wordCount\":970,\"author\":{\"@type\":\"Organization\",\"name\":\"Aurum team\",\"url\":\"https://aurumnet.xyz\"},\"publisher\":{\"@id\":\"https://aurumnet.xyz/#organization\"},\"isPartOf\":{\"@id\":\"https://aurumnet.xyz/blog#webpage\"}},{\"@type\":\"FAQPage\",\"@id\":\"https://aurumnet.xyz/blog/connect-ai-without-an-ai-server#faq\",\"mainEntity\":[{\"@type\":\"Question\",\"name\":\"Do I need to pay to use Aurum?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"No. Aurum is free, and free models cost nothing. Paid models are billed by OpenRouter to your own account.\"}},{\"@type\":\"Question\",\"name\":\"Can the site spend more than $5 of my credit?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Not with the key it asks for. The limit is set on the key at OpenRouter, so it holds even if the page misbehaves. You can raise it yourself when you approve the key.\"}},{\"@type\":\"Question\",\"name\":\"What happens when I close the tab?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"The key is kept in that tab's session storage, so it is gone with the tab. Connect again next time; it takes a few seconds.\"}},{\"@type\":\"Question\",\"name\":\"Can I use my OpenRouter account in my own tools as well?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Yes. The local gateway keeps your OpenRouter key on your computer and gives each app its own local key and daily budget.\"}}]}]}" }} />
      <S00Article />
      <S01Seam />
      <S02Div />
      <S03Div />
    </SiteShell>
  );
}
