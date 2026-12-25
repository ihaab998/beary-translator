import { motion } from 'framer-motion';
import { UI_STRINGS, type UiLang } from '../i18n/ui';
import { MODE_OPTIONS, type SearchMode } from '../types/dictionary';

interface ModeSelectorProps {
  mode: SearchMode;
  uiLang: UiLang;
  onChange: (mode: SearchMode) => void;
}

export function ModeSelector({ mode, uiLang, onChange }: ModeSelectorProps) {
  const modeCopyMap = UI_STRINGS[uiLang].modes;
  const isKn = uiLang === 'kn';

  return (
    <div
      role="tablist"
      aria-label={
        isKn ? 'ಅನುವಾದ ದಿಕ್ಕು ಆಯ್ಕೆ ಮಾಡಿ' : 'Translation direction'
      }
      className="no-scrollbar flex w-full snap-x snap-mandatory gap-1 overflow-x-auto rounded-2xl border border-zinc-200/80 bg-zinc-200/50 p-1 backdrop-blur-md transition-colors duration-200 sm:grid sm:grid-cols-3 sm:overflow-visible dark:border-white/[0.08] dark:bg-white/[0.03]"
    >
      {MODE_OPTIONS.map((option) => {
        const isActive = option.id === mode;
        const localized = modeCopyMap[option.id];

        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            data-tour={`mode-${option.id}`}
            aria-selected={isActive}
            aria-label={localized.label}
            title={localized.description}
            onClick={() => onChange(option.id)}
            className={`relative flex min-h-[48px] min-w-[114px] flex-1 shrink-0 snap-center cursor-pointer flex-col items-center justify-center rounded-xl px-2.5 py-2 text-center transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 sm:min-h-[44px] sm:min-w-0 sm:flex-row sm:px-3 sm:py-2.5 dark:focus-visible:ring-emerald-400/50 ${
              isActive
                ? 'text-zinc-900 dark:text-zinc-50'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            } ${isKn ? 'font-kannada' : ''}`}
          >
            {isActive && (
              <motion.span
                layoutId="active-mode-pill"
                transition={{
                  type: 'spring',
                  stiffness: 520,
                  damping: 38,
                  mass: 0.75,
                }}
                className="absolute inset-0 rounded-xl border border-zinc-200/90 bg-white shadow-[0_1px_4px_rgba(0,0,0,0.08)] transition-colors duration-200 dark:border-white/[0.12] dark:bg-white/[0.1] dark:shadow-[0_1px_8px_rgba(0,0,0,0.35)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 flex flex-col leading-tight sm:hidden">
              <span className="text-[13px] font-semibold whitespace-nowrap">
                {localized.mobileSource}
              </span>
              <span
                className={`mt-0.5 text-[10.5px] font-normal whitespace-nowrap ${
                  isActive
                    ? 'text-zinc-600 dark:text-zinc-300'
                    : 'text-zinc-500'
                }`}
              >
                {localized.mobileTarget}
              </span>
            </span>
            <span className="relative z-10 hidden text-[13px] font-medium whitespace-nowrap sm:inline">
              {localized.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
