import Head from 'next/head';
import type { ReactNode } from 'react';

import BottomNav from './BottomNav';

type Props = { title?: string; children: ReactNode };

export default function Layout({ title, children }: Props) {
  const fullTitle = title ? `${title} — MADO` : 'MADO';
  return (
    <>
      <Head>
        <title>{fullTitle}</title>
      </Head>
      <main className="pb-nav mx-auto min-h-screen max-w-2xl px-4">{children}</main>
      <BottomNav />
    </>
  );
}
