import { Search } from 'lucide-react';
import { useRouter } from 'next/router';
import { useState, type FormEvent } from 'react';

import { useLang } from '@/context/lang';

export default function SearchBar({ initial = '', autoFocus = false }: { initial?: string; autoFocus?: boolean }) {
  const { t } = useLang();
  const router = useRouter();
  const [value, setValue] = useState(initial);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    router.push(q ? { pathname: '/search', query: { q } } : '/search');
  };

  return (
    <form onSubmit={onSubmit} className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-card">
      <Search className="h-5 w-5 shrink-0 text-cocoa-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={t('search_placeholder')}
        aria-label={t('search')}
        autoFocus={autoFocus}
        className="min-w-0 flex-1 bg-transparent py-1 text-[15px] placeholder:text-cocoa-400"
      />
      <button type="submit" className="rounded-xl bg-cocoa px-3 py-1.5 text-[13px] font-semibold text-white">
        {t('search_btn')}
      </button>
    </form>
  );
}
