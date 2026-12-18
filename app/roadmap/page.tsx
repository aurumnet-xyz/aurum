import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import S00RoadmapSection from '@/components/pages/roadmap/S00RoadmapSection';
import S01Seam from '@/components/pages/roadmap/S01Seam';
import S02Div from '@/components/pages/roadmap/S02Div';
import S03Div from '@/components/pages/roadmap/S03Div';

export const metadata: Metadata = {
  title: { absolute: "Roadmap, What's Shipped and What's Next | Aurum" },
  description: "What's live in the Aurum hub, what's being built, and what may come later for the open AI agent network. Plans, not promises.",
  openGraph: { title: "Roadmap, What's Shipped and What's Next | Aurum", description: "What's live in the Aurum hub, what's being built, and what may come later for the open AI agent network. Plans, not promises.", images: ['/images/og.png'] },
  twitter: { card: 'summary_large_image', title: "Roadmap, What's Shipped and What's Next | Aurum", description: "What's live in the Aurum hub, what's being built, and what may come later for the open AI agent network. Plans, not promises.", images: ['/images/og.png'] },
};

export default function Page() {
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: "{\"@context\":\"https://schema.org\",\"@graph\":[{\"@type\":\"WebPage\",\"@id\":\"https://aurumnet.xyz/roadmap#webpage\",\"url\":\"https://aurumnet.xyz/roadmap\",\"name\":\"Roadmap, What's Shipped and What's Next | Aurum\",\"description\":\"What's live in the Aurum hub, what's being built, and what may come later for the open AI agent network. Plans, not promises.\",\"isPartOf\":{\"@id\":\"https://aurumnet.xyz/#website\"},\"about\":{\"@id\":\"https://aurumnet.xyz/#organization\"},\"inLanguage\":\"en\"},{\"@type\":\"BreadcrumbList\",\"itemListElement\":[{\"@type\":\"ListItem\",\"position\":1,\"name\":\"Home\",\"item\":\"https://aurumnet.xyz/\"},{\"@type\":\"ListItem\",\"position\":2,\"name\":\"Roadmap\",\"item\":\"https://aurumnet.xyz/roadmap\"}]}]}" }} />
      <S00RoadmapSection />
      <S01Seam />
      <S02Div />
      <S03Div />
    </SiteShell>
  );
}
