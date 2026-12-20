import { useLang } from '@/context/lang';
import { LANGS } from '@/lib/i18n';

export default function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="flex shrink-0 rounded-full bg-navy-100 p-0.5" role="group" aria-label="Language">
      {LANGS.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setLang(option)}
          aria-pressed={lang === option}
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase transition ${
            lang === option ? 'bg-navy text-white' : 'text-navy-500 hover:text-navy'
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
