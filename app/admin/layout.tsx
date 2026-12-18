import type { Metadata } from 'next';
import { BRAND } from '@/lib/brand';
import '../hub/hub.css';

export const metadata: Metadata = {
  title: `Admin | ${BRAND.name}`,
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="hub" style={{ paddingTop: 72 }}>
      <div className="hub-wrap" style={{ maxWidth: 640 }}>{children}</div>
    </div>
  );
}
