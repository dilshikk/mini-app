import { Search } from 'lucide-react';
import { useRouter } from 'next/router';
import { useState, type FormEvent } from 'react';

import { useLang } from '@/context/lang';

/** Поле поиска. Ищет по Enter / кнопке «Найти» на клавиатуре. */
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
    <form
      onSubmit={onSubmit}
      role="search"
      className="flex items-center gap-2 rounded-xl border border-navy-200 bg-white px-3 transition focus-within:border-navy-400"
    >
      <Search className="h-4 w-4 shrink-0 text-navy-400" />
      <input
        type="search"
        enterKeyHint="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={t('search_placeholder')}
        aria-label={t('search')}
        autoFocus={autoFocus}
        className="min-w-0 flex-1 appearance-none border-0 bg-transparent py-2.5 text-[15px] shadow-none outline-none ring-0 placeholder:text-navy-400 focus:outline-none focus:ring-0 focus-visible:outline-none"
      />
    </form>
  );
}
