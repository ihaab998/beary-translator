import { forwardRef, type FormEvent, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Search, X } from 'lucide-react';
import { UI_STRINGS, type UiLang } from '../i18n/ui';
import type { SearchMode } from '../types/dictionary';

interface SearchBarProps {
  value: string;
  mode: SearchMode;
  uiLang: UiLang;
  isLoading: boolean;
  onChange: (value: string) => void;
  onClear: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

const KANNADA_RE = /[\u0C80-\u0CFF]/;

export const SearchBar = forwardRef<HTMLInputElement, SearchBarProps>(
  function SearchBar(
    { value, mode, uiLang, isLoading, onChange, onClear, onSubmit },
    ref,
  ) {
    const copy = UI_STRINGS[uiLang];
    const modeCopy = copy.modes[mode];
    const useKannadaFont = KANNADA_RE.test(value) || (uiLang === 'kn' && !value);

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      // Guard Kannada/Indic IME composition so pressing Enter confirms the syllable cleanly
      if (
        event.key === 'Enter' &&
        (event.nativeEvent.isComposing || event.keyCode === 229)
      ) {
        event.preventDefault();
      }
    };

    return (
      <form
        role="search"
        onSubmit={onSubmit}
        noValidate
        data-tour="search-bar"
        className="group relative flex min-h-[56px] items-center rounded-2xl border border-zinc-200/90 bg-white px-4 py-2 shadow-[0_8px_30px_-14px_rgba(0,0,0,0.1)] backdrop-blur-xl transition-all duration-200 focus-within:border-emerald-600/50 focus-within:shadow-[0_0_0_3px_rgba(5,150,105,0.1),0_8px_30px_-14px_rgba(0,0,0,0.1)] sm:px-5 sm:py-3 dark:border-white/[0.09] dark:bg-white/[0.035] dark:shadow-[0_12px_40px_-16px_rgba(0,0,0,0.75)] dark:focus-within:border-emerald-400/40 dark:focus-within:bg-white/[0.05] dark:focus-within:shadow-[0_0_0_3px_rgba(52,211,153,0.08),0_12px_40px_-16px_rgba(0,0,0,0.75)]"
      >
        <button
          type="submit"
          aria-label={copy.search.submitAria}
          title={copy.search.submitAria}
          className="mr-3 flex shrink-0 cursor-pointer items-center justify-center rounded-md bg-transparent p-0 text-zinc-400 transition-colors duration-200 hover:text-zinc-700 group-focus-within:text-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 dark:hover:text-zinc-200 dark:group-focus-within:text-emerald-300/90 dark:focus-visible:ring-emerald-400/50"
        >
          {isLoading ? (
            <Loader2
              className="h-5 w-5 animate-spin text-emerald-600 dark:text-emerald-400/80"
              aria-hidden="true"
            />
          ) : (
            <Search className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        <input
          ref={ref}
          id="translator-search"
          name="query"
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={modeCopy.placeholder}
          aria-label={modeCopy.placeholder}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
          className={`min-h-[44px] w-full min-w-0 bg-transparent text-[16px] leading-normal text-zinc-900 placeholder:text-zinc-400 focus:outline-none sm:text-[18px] dark:text-zinc-50 dark:placeholder:text-zinc-500 ${
            useKannadaFont ? 'font-kannada' : 'font-sans'
          }`}
        />

        <div className="-mr-2 ml-1 flex shrink-0 items-center">
          <AnimatePresence mode="popLayout" initial={false}>
            {value && (
              <motion.button
                key="clear-btn"
                type="button"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.14 }}
                onClick={onClear}
                aria-label={copy.search.clearAria}
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 active:scale-95 dark:text-zinc-400 dark:hover:bg-white/[0.1] dark:hover:text-white dark:focus-visible:ring-emerald-400/50"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 dark:bg-white/[0.08]">
                  <X className="h-4 w-4" aria-hidden="true" />
                </span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </form>
    );
  },
);
