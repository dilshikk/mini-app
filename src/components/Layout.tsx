import Head from 'next/head';
import { useRouter } from 'next/router';
import type { ReactNode } from 'react';

import { ADMIN_LOGIN_PATH, isAdminPath } from '@/lib/admin-nav';

import AdminSidebar from './AdminSidebar';
import BottomNav from './BottomNav';

type Props = { title?: string; children: ReactNode };

export default function Layout({ title, children }: Props) {
  const { pathname } = useRouter();
  // Админка: боковое меню и широкая колонка под таблицы на компьютере, страницы не индексируются
  const admin = isAdminPath(pathname) && pathname !== ADMIN_LOGIN_PATH;
  const fullTitle = title ? `${title} — UNICOM MARKET` : 'UNICOM MARKET';
  return (
    <>
      <Head>
        <title>{fullTitle}</title>
        {admin && <meta name="robots" content="noindex, nofollow" />}
      </Head>
      {admin && <AdminSidebar />}
      <main
        className={`pb-nav mx-auto min-h-screen max-w-2xl px-4 ${
          admin ? 'lg:ml-60 lg:max-w-6xl lg:px-10 lg:pb-10 lg:pt-4 2xl:max-w-7xl' : ''
        }`}
      >
        {children}
      </main>
      <div className={admin ? 'lg:hidden' : undefined}>
        <BottomNav />
      </div>
    </>
  );
}
