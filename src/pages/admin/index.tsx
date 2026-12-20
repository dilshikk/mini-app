import { useRouter } from 'next/router';
import { useEffect } from 'react';

/** Админка состоит из одного раздела — меню. */
export default function AdminIndexPage() {
  const router = useRouter();
  useEffect(() => {
    void router.replace('/admin/products');
  }, [router]);
  return null;
}
