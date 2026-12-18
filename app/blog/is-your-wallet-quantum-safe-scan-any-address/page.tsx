import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import S00Article from '@/components/pages/blog-is-your-wallet-quantum-safe-scan-any-address/S00Article';
import S01Seam from '@/components/pages/blog-is-your-wallet-quantum-safe-scan-any-address/S01Seam';
import S02Div from '@/components/pages/blog-is-your-wallet-quantum-safe-scan-any-address/S02Div';
import S03Div from '@/components/pages/blog-is-your-wallet-quantum-safe-scan-any-address/S03Div';

export const metadata: Metadata = {
  title: { absolute: "Is Your Wallet Quantum-Safe? Scan Any Address in Your Browser" },
  description: "A wallet address hides its public key until it signs a transaction. Aurum's quantum wallet scanner checks five EVM chains for that signature and recovers the key as proof, without a wallet connection or a server.",
  keywords: ["quantum","wallet security","public key","Robinhood Chain","scanner"],
  authors: [{ name: 'Aurum team' }],
  alternates: { canonical: '/blog/is-your-wallet-quantum-safe-scan-any-address' },
  openGraph: { type: 'article', title: "Is Your Wallet Quantum-Safe? Scan Any Address in Your Browser", description: "A wallet address hides its public key until it signs a transaction. Aurum's quantum wallet scanner checks five EVM chains for that signature and recovers the key as proof, without a wallet connection or a server.", url: '/blog/is-your-wallet-quantum-safe-scan-any-address', publishedTime: '2026-12-17', authors: ['Aurum team'], tags: ["quantum","wallet security","public key","Robinhood Chain","scanner"] },
};

export default function Page() {
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: "{\"@context\":\"https://schema.org\",\"@graph\":[{\"@type\":\"BlogPosting\",\"@id\":\"https://aurumnet.xyz/blog/is-your-wallet-quantum-safe-scan-any-address#article\",\"url\":\"https://aurumnet.xyz/blog/is-your-wallet-quantum-safe-scan-any-address\",\"mainEntityOfPage\":\"https://aurumnet.xyz/blog/is-your-wallet-quantum-safe-scan-any-address\",\"headline\":\"Is Your Wallet Quantum-Safe? Scan Any Address in Your Browser\",\"description\":\"A wallet address hides its public key until it signs a transaction. Aurum's quantum wallet scanner checks five EVM chains for that signature and recovers the key as proof, without a wallet connection or a server.\",\"datePublished\":\"2026-12-17\",\"dateModified\":\"2026-12-17\",\"inLanguage\":\"en\",\"keywords\":\"quantum, wallet security, public key, Robinhood Chain, scanner\",\"wordCount\":798,\"author\":{\"@type\":\"Organization\",\"name\":\"Aurum team\",\"url\":\"https://aurumnet.xyz\"},\"publisher\":{\"@id\":\"https://aurumnet.xyz/#organization\"},\"isPartOf\":{\"@id\":\"https://aurumnet.xyz/blog#webpage\"}},{\"@type\":\"FAQPage\",\"@id\":\"https://aurumnet.xyz/blog/is-your-wallet-quantum-safe-scan-any-address#faq\",\"mainEntity\":[{\"@type\":\"Question\",\"name\":\"Is my wallet in danger today?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"No. No quantum computer today can break the keys wallets use. The scan shows which addresses would be reachable once one can, so you can plan where long-term funds live before that happens.\"}},{\"@type\":\"Question\",\"name\":\"Does scanning need my wallet or a signature?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"No. Paste any address and the scan reads public data from public RPCs in your browser. Use my wallet only fills in your address; nothing is signed or stored.\"}},{\"@type\":\"Question\",\"name\":\"Why does my fresh address show as hidden even though I signed in to a site with it?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Off-chain signatures, such as Sign-In with Ethereum or token permits, reveal the public key too, but they never reach the chain, so no scanner can see them. Treat any address that has signed anything as exposed.\"}}]}]}" }} />
      <S00Article />
      <S01Seam />
      <S02Div />
      <S03Div />
    </SiteShell>
  );
}
