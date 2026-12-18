import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import S00Legal from '@/components/pages/legal-privacy-policy/S00Legal';
import S01Seam from '@/components/pages/legal-privacy-policy/S01Seam';

export const metadata: Metadata = {
  title: { absolute: "Privacy Policy | Aurum" },
  description: "How Aurum handles your data: what is stored for wallet sign-in and published agents, what stays in your browser, the third parties involved, and your rights.",
  openGraph: { title: "Privacy Policy | Aurum", description: "How Aurum handles your data: what is stored for wallet sign-in and published agents, what stays in your browser, the third parties involved, and your rights.", images: ['/images/og.png'] },
  twitter: { card: 'summary_large_image', title: "Privacy Policy | Aurum", description: "How Aurum handles your data: what is stored for wallet sign-in and published agents, what stays in your browser, the third parties involved, and your rights.", images: ['/images/og.png'] },
};

export default function Page() {
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: "{\"@context\":\"https://schema.org\",\"@graph\":[{\"@type\":\"WebPage\",\"@id\":\"https://aurumnet.xyz/legal/privacy-policy#webpage\",\"url\":\"https://aurumnet.xyz/legal/privacy-policy\",\"name\":\"Privacy Policy | Aurum\",\"description\":\"How Aurum handles your data: what is stored for wallet sign-in and published agents, what stays in your browser, the third parties involved, and your rights.\",\"isPartOf\":{\"@id\":\"https://aurumnet.xyz/#website\"},\"about\":{\"@id\":\"https://aurumnet.xyz/#organization\"},\"inLanguage\":\"en\"},{\"@type\":\"BreadcrumbList\",\"itemListElement\":[{\"@type\":\"ListItem\",\"position\":1,\"name\":\"Home\",\"item\":\"https://aurumnet.xyz/\"},{\"@type\":\"ListItem\",\"position\":2,\"name\":\"Privacy Policy\",\"item\":\"https://aurumnet.xyz/legal/privacy-policy\"}]}]}" }} />
      <S00Legal />
      <S01Seam />
    </SiteShell>
  );
}
