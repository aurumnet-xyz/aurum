import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import S00MainHeroSection from '@/components/pages/home/S00MainHeroSection';
import S01EstimateSection from '@/components/pages/home/S01EstimateSection';
import S02Seam from '@/components/pages/home/S02Seam';
import S03BenefitsSection from '@/components/pages/home/S03BenefitsSection';
import S04Seam from '@/components/pages/home/S04Seam';
import S05IdeSection from '@/components/pages/home/S05IdeSection';
import S06Seam from '@/components/pages/home/S06Seam';
import S07ShowcaseSection from '@/components/pages/home/S07ShowcaseSection';
import S08Seam from '@/components/pages/home/S08Seam';
import S09PricingSection from '@/components/pages/home/S09PricingSection';
import S10Seam from '@/components/pages/home/S10Seam';
import S11FaqSection from '@/components/pages/home/S11FaqSection';
import S12Seam from '@/components/pages/home/S12Seam';
import S13Div from '@/components/pages/home/S13Div';
import S14Div from '@/components/pages/home/S14Div';
import FooterResurface from '@/components/pages/home/FooterResurface';

export const metadata: Metadata = { title: { absolute: 'Aurum | The open AI agent network' } };

export default function Page() {
  return (
    <SiteShell footerTop={<FooterResurface />}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: "{\"@context\":\"https://schema.org\",\"@graph\":[{\"@type\":\"WebPage\",\"@id\":\"https://aurumnet.xyz/#webpage\",\"url\":\"https://aurumnet.xyz/\",\"name\":\"Aurum | The open AI agent network\",\"description\":\"Launch an AI agent in a minute, publish it to the network and earn points when other people run it. Bring your own OpenRouter account. Live model prices and Robinhood Chain stats.\",\"isPartOf\":{\"@id\":\"https://aurumnet.xyz/#website\"},\"about\":{\"@id\":\"https://aurumnet.xyz/#organization\"},\"inLanguage\":\"en\"}]}" }} />
      <S00MainHeroSection />
      <S01EstimateSection />
      <S02Seam />
      <S03BenefitsSection />
      <S04Seam />
      <S05IdeSection />
      <S06Seam />
      <S07ShowcaseSection />
      <S08Seam />
      <S09PricingSection />
      <S10Seam />
      <S11FaqSection />
      <S12Seam />
      <S13Div />
      <S14Div />
    </SiteShell>
  );
}
