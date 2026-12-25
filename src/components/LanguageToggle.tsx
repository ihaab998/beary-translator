import { Languages } from 'lucide-react';
import { UI_STRINGS, type UiLang } from '../i18n/ui';

interface LanguageToggleProps {
  lang: UiLang;
  onToggle: () => void;
}

export function LanguageToggle({ lang, onToggle }: LanguageToggleProps) {
  const copy = UI_STRINGS[lang];

  return (
    <button
      type="button"
      data-tour="lang-toggle"
      onClick={onToggle}
      aria-label={copy.langToggleAria}
      title={copy.langToggleAria}
      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 rounded-full border border-zinc-200/85 bg-white/90 px-2 py-1 pl-3 text-[12.5px] shadow-[0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur-md transition-colors duration-200 hover:border-zinc-300 hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 active:scale-[0.98] dark:border-white/[0.1] dark:bg-white/[0.035] dark:shadow-none dark:hover:border-white/[0.18] dark:hover:bg-white/[0.07] dark:focus-visible:ring-emerald-400/50"
    >
      <Languages
        className="h-3.5 w-3.5 shrink-0 text-zinc-500 dark:text-zinc-400"
        aria-hidden="true"
      />
      <span
        className={`rounded-full px-2.5 py-1 font-medium transition-colors duration-200 ${
          lang === 'en'
            ? 'bg-emerald-600/[0.12] text-emerald-700 dark:bg-emerald-400/[0.16] dark:text-emerald-200'
            : 'text-zinc-500 dark:text-zinc-400'
        }`}
      >
        EN
      </span>
      <span
        className={`font-kannada rounded-full px-2.5 py-1 font-medium transition-colors duration-200 ${
          lang === 'kn'
            ? 'bg-emerald-600/[0.12] text-emerald-700 dark:bg-emerald-400/[0.16] dark:text-emerald-200'
            : 'text-zinc-500 dark:text-zinc-400'
        }`}
      >
        ಕನ್ನಡ
      </span>
    </button>
  );
}
