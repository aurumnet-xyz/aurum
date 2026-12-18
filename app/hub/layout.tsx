import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import { HubBar } from '@/components/hub/hub-bar';
import { Toaster } from '@/components/hub/toast';
import { BRAND } from '@/lib/brand';
import './hub.css';

export const metadata: Metadata = {
  title: { template: `%s | ${BRAND.name}`, default: `${BRAND.name} Hub` },
  description: `Launch an AI agent, publish it to the network, follow AI model prices and Robinhood Chain on ${BRAND.name}.`,
};

export default function HubLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell>
      <div className="hub">
        <div className="hub-wrap">
          <HubBar />
          {children}
        </div>
        <Toaster />
      </div>
    </SiteShell>
  );
}
