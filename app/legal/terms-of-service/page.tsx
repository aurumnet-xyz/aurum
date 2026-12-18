import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import S00Legal from '@/components/pages/legal-terms-of-service/S00Legal';
import S01Seam from '@/components/pages/legal-terms-of-service/S01Seam';

export const metadata: Metadata = {
  title: { absolute: "Terms of Service | Aurum" },
  description: "The terms for using Aurum, the free open AI agent network: your OpenRouter account, wallet sign-in, publishing agents, points and acceptable use.",
  openGraph: { title: "Terms of Service | Aurum", description: "The terms for using Aurum, the free open AI agent network: your OpenRouter account, wallet sign-in, publishing agents, points and acceptable use.", images: ['/images/og.png'] },
  twitter: { card: 'summary_large_image', title: "Terms of Service | Aurum", description: "The terms for using Aurum, the free open AI agent network: your OpenRouter account, wallet sign-in, publishing agents, points and acceptable use.", images: ['/images/og.png'] },
};

export default function Page() {
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: "{\"@context\":\"https://schema.org\",\"@graph\":[{\"@type\":\"WebPage\",\"@id\":\"https://aurumnet.xyz/legal/terms-of-service#webpage\",\"url\":\"https://aurumnet.xyz/legal/terms-of-service\",\"name\":\"Terms of Service | Aurum\",\"description\":\"The terms for using Aurum, the free open AI agent network: your OpenRouter account, wallet sign-in, publishing agents, points and acceptable use.\",\"isPartOf\":{\"@id\":\"https://aurumnet.xyz/#website\"},\"about\":{\"@id\":\"https://aurumnet.xyz/#organization\"},\"inLanguage\":\"en\"},{\"@type\":\"BreadcrumbList\",\"itemListElement\":[{\"@type\":\"ListItem\",\"position\":1,\"name\":\"Home\",\"item\":\"https://aurumnet.xyz/\"},{\"@type\":\"ListItem\",\"position\":2,\"name\":\"Terms of Service\",\"item\":\"https://aurumnet.xyz/legal/terms-of-service\"}]}]}" }} />
      <S00Legal />
      <S01Seam />
    </SiteShell>
  );
}
