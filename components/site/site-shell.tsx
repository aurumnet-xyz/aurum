import Header from '@/components/site/header';
import Footer from '@/components/site/footer';
import { SiteFX } from '@/components/fx/site-fx';

/* ============================================================
 * SiteShell — header + main + footer
 * ============================================================ */
export function SiteShell({ children, footerTop }: { children: React.ReactNode; footerTop?: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <Header />
      <main className="relative z-1 flex flex-1 flex-col bg-black [&>*:first-child]:flex-1">{children}</main>
      <Footer top={footerTop} />
      <SiteFX />
    </div>
  );
}
