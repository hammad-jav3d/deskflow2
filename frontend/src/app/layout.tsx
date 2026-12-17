import type { Metadata } from 'next';
import { Providers } from '@/components/Providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'DeskFlow — Multi-Tenant Support Ticket SaaS',
  description:
    'Real-time multi-tenant support ticketing platform built with Next.js 15, React 19, TanStack Query, and Express.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
