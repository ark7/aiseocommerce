import type { Metadata } from 'next';
import { NOINDEX_ROBOTS_METADATA } from '@/lib/seoIndexing';

export const metadata: Metadata = {
  title: 'Portal Billing & Pembayaran',
  robots: NOINDEX_ROBOTS_METADATA,
};

export default function BillingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
