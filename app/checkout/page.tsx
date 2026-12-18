import type { Metadata } from 'next';
import S00Aside from '@/components/pages/checkout/S00Aside';
import S01Main from '@/components/pages/checkout/S01Main';

export const metadata: Metadata = {
  title: { absolute: "Get started | Aurum" },
  description: "Get started with Aurum in six steps: open the hub, connect OpenRouter, pick a template, run your agent, publish it with a wallet and earn points.",
  openGraph: { title: "Get started | Aurum", description: "Get started with Aurum in six steps: open the hub, connect OpenRouter, pick a template, run your agent, publish it with a wallet and earn points.", images: ['/images/og.png'] },
  twitter: { card: 'summary_large_image', title: "Get started | Aurum", description: "Get started with Aurum in six steps: open the hub, connect OpenRouter, pick a template, run your agent, publish it with a wallet and earn points.", images: ['/images/og.png'] },
};

export default function Page() {
  return (
    <div className="grid min-h-svh grid-cols-1 grid-rows-[auto_1fr] bg-black text-white lg:grid-cols-12 lg:grid-rows-1">
      <S00Aside />
      <S01Main />
    </div>
  );
}
