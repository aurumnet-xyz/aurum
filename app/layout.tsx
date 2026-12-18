import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://aurumnet.xyz'),
  title: 'Aurum | The open AI agent network',
  description:
    'Launch an AI agent in a minute, publish it to the network and earn points when other people run it. Bring your own OpenRouter account. Live model prices and Robinhood Chain stats.',
  // app/icon.svg and app/apple-icon.png are picked up by Next; this PNG is the fallback for browsers without SVG favicons
  icons: { icon: [{ url: '/icon.svg', type: 'image/svg+xml' }, { url: '/icons/icon-192.png', type: 'image/png', sizes: '192x192' }] },
  openGraph: { images: ['/images/og.png'] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="Ur3q_a_variable iaM1Ya_variable">
      <body>{children}</body>
    </html>
  );
}
