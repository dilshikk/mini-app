import { useLang } from '@/context/lang';
import type { Lang } from '@/lib/i18n';

const OPTIONS: Lang[] = ['ru', 'uz'];

export default function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="flex rounded-full bg-white/80 p-0.5 shadow-card" role="group" aria-label="Language">
      {OPTIONS.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setLang(option)}
          aria-pressed={lang === option}
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase transition ${
            lang === option ? 'bg-cocoa text-white' : 'text-cocoa-500'
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
