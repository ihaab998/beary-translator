import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { MotionConfig } from 'framer-motion';
import { HelpCircle } from 'lucide-react';
import { ModeSelector } from './components/ModeSelector';
import { SearchBar } from './components/SearchBar';
import { ResultCard } from './components/ResultCard';
import {
  InitialState,
  MultiWordHintBanner,
  NoMatchesState,
} from './components/EmptyState';
import { StatusPill } from './components/StatusPill';
import { LanguageToggle } from './components/LanguageToggle';
import { ThemeToggle } from './components/ThemeToggle';
import { SpotlightTour } from './components/SpotlightTour';
import { useDictionarySearch } from './hooks/useDictionarySearch';
import { useTheme } from './hooks/useTheme';
import { UI_STRINGS, type UiLang } from './i18n/ui';
import type { SampleQuery, SearchMode } from './types/dictionary';

// Bumped to v2 so users who dismissed v1 see the updated tour introducing the EN/ಕನ್ನಡ toggle once
const TOUR_STORAGE_KEY = 'beary_tour_v2_completed';
const UI_LANG_STORAGE_KEY = 'beary_ui_lang_v1';

function getInitialUiLang(): UiLang {
  try {
    return window.localStorage.getItem(UI_LANG_STORAGE_KEY) === 'kn'
      ? 'kn'
      : 'en';
  } catch {
    return 'en';
  }
}

function persistUiLang(lang: UiLang): void {
  try {
    window.localStorage.setItem(UI_LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

function hasCompletedTour(): boolean {
  try {
    return window.localStorage.getItem(TOUR_STORAGE_KEY) === '1';
  } catch {
    return true;
  }
}

function markTourCompleted(): void {
  try {
    window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

export function App() {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<SearchMode>('english');
  const [uiLang, setUiLang] = useState<UiLang>(() => getInitialUiLang());
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const { preference: themePreference, cycleTheme } = useTheme();

  const copy = UI_STRINGS[uiLang];
  const isKn = uiLang === 'kn';

  const {
    status,
    errorMessage,
    wordCount,
    source,
    results,
    total,
    detectedScript,
    durationMs,
    isSearching,
    settledQuery,
    flushSearch,
    retry,
  } = useDictionarySearch(query, mode);

  const trimmedQuery = query.trim();
  const isReady = status === 'ready';

  // Sync <html lang> and document title with active UI language
  useEffect(() => {
    document.documentElement.lang = copy.htmlLang;
    document.title = copy.pageTitle;
  }, [copy.htmlLang, copy.pageTitle]);

  // Auto-start the interactive tour once on first visit after initial layout settles
  useEffect(() => {
    if (hasCompletedTour()) return;

    const timer = window.setTimeout(() => {
      setMode('english');
      setQuery('');
      setTourStepIndex(0);
      setIsTourOpen(true);
    }, 280);

    return () => window.clearTimeout(timer);
  }, []);

  const handleToggleUiLang = useCallback(() => {
    setUiLang((prev) => {
      const next: UiLang = prev === 'en' ? 'kn' : 'en';
      persistUiLang(next);
      return next;
    });
  }, []);

  const handleCloseTour = useCallback(() => {
    markTourCompleted();
    setIsTourOpen(false);
    setMode('english');
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 80);
  }, []);

  const handleStartTour = useCallback(() => {
    // Reset to a clean empty state so every tour target (including Quick Examples) is visible
    setQuery('');
    setMode('english');
    setTourStepIndex(0);
    setIsTourOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleClear = useCallback(() => {
    setQuery('');
    inputRef.current?.focus();
  }, []);

  const handleSearchSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      if (!query.trim()) {
        inputRef.current?.focus();
        return;
      }

      flushSearch(query);

      // Release focus synchronously to dismiss mobile keyboards and let laptop keys scroll results
      inputRef.current?.blur();
      if (
        document.activeElement instanceof HTMLElement &&
        event.currentTarget.contains(document.activeElement)
      ) {
        document.activeElement.blur();
      }

      const resultsEl = resultsRef.current;
      if (resultsEl) {
        const rect = resultsEl.getBoundingClientRect();
        const viewportHeight =
          window.innerHeight || document.documentElement.clientHeight;
        if (rect.top < 0 || rect.top > viewportHeight - 120) {
          resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    },
    [query, flushSearch],
  );

  const handleSelectSample = useCallback((sample: SampleQuery) => {
    setMode(sample.recommendedMode);
    setQuery(sample.term);
    inputRef.current?.focus();
  }, []);

  const handleSynonymClick = useCallback((synonym: string) => {
    // Synonym chips are always Beary headwords, so switch to Beary mode
    setMode('beary');
    setQuery(synonym);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    inputRef.current?.focus();
  }, []);

  // Global keyboard shortcuts: '/' or Cmd/Ctrl+K to focus, Esc to clear
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTourOpen) return;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      if (
        event.key === '/' &&
        document.activeElement !== inputRef.current &&
        !(document.activeElement instanceof HTMLInputElement) &&
        !(document.activeElement instanceof HTMLTextAreaElement)
      ) {
        event.preventDefault();
        inputRef.current?.focus();
        return;
      }

      if (
        event.key === 'Escape' &&
        document.activeElement === inputRef.current &&
        query.length > 0
      ) {
        event.preventDefault();
        setQuery('');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [query, isTourOpen]);

  const showNoMatches =
    isReady &&
    trimmedQuery.length > 0 &&
    !isSearching &&
    settledQuery.trim() === trimmedQuery &&
    results.length === 0;

  const topMatchSummary =
    total > results.length ? copy.results.topOfTotal(results.length, total) : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-[100dvh] flex-col">
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-[max(4rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:pt-14">
          {/* Top-right compact icon-only theme control (anchors to viewport corner on desktop) */}
          <div className="mb-2 flex justify-end sm:absolute sm:right-6 sm:top-5 sm:z-20 sm:mb-0">
            <ThemeToggle
              preference={themePreference}
              uiLang={uiLang}
              onCycle={cycleTheme}
            />
          </div>

          {/* Header */}
          <header className="mb-7 flex flex-col items-center text-center sm:mb-9">
            <h1
              className={`text-[26px] font-semibold tracking-[-0.025em] text-zinc-900 transition-colors duration-200 sm:text-[34px] dark:text-zinc-50 ${
                isKn ? 'font-kannada leading-tight' : ''
              }`}
            >
              {copy.appTitle}
            </h1>

            <div className="mt-4 flex w-full flex-wrap items-center justify-center gap-2">
              <StatusPill
                status={status}
                wordCount={wordCount}
                source={source}
                errorMessage={errorMessage}
                uiLang={uiLang}
                onRetry={retry}
              />
              <LanguageToggle lang={uiLang} onToggle={handleToggleUiLang} />
              <button
                type="button"
                onClick={handleStartTour}
                className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-zinc-200/85 bg-white/90 px-3.5 py-2 text-[12.5px] font-medium text-zinc-700 shadow-[0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur-md transition-colors duration-200 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 active:scale-[0.98] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:shadow-none dark:hover:border-white/[0.16] dark:hover:bg-white/[0.07] dark:hover:text-white dark:focus-visible:ring-emerald-400/50 ${
                  isKn ? 'font-kannada' : ''
                }`}
              >
                <HelpCircle className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                <span>{copy.howToUse}</span>
              </button>
            </div>
          </header>

          {/* Controls */}
          <section
            aria-label={isKn ? 'ಹುಡುಕಾಟ ನಿಯಂತ್ರಣಗಳು' : 'Search controls'}
            className="space-y-3"
          >
            <ModeSelector mode={mode} uiLang={uiLang} onChange={setMode} />
            <SearchBar
              ref={inputRef}
              value={query}
              mode={mode}
              uiLang={uiLang}
              isLoading={status !== 'ready' && status !== 'error'}
              onChange={setQuery}
              onClear={handleClear}
              onSubmit={handleSearchSubmit}
            />
          </section>

          {/* Results area */}
          <section
            ref={resultsRef}
            aria-label={isKn ? 'ಅನುವಾದ ಫಲಿತಾಂಶಗಳು' : 'Translation results'}
            aria-live="polite"
            className="mt-6 flex-1 scroll-mt-4"
          >
            {!trimmedQuery ? (
              <InitialState
                uiLang={uiLang}
                onSelectSample={handleSelectSample}
              />
            ) : status !== 'ready' && status !== 'error' ? (
              <div
                className="space-y-3"
                aria-label={isKn ? 'ನಿಘಂಟು ಲೋಡ್ ಆಗುತ್ತಿದೆ' : 'Loading dictionary'}
              >
                {[0, 1, 2].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="h-[132px] animate-pulse rounded-2xl border border-zinc-200/70 bg-zinc-100/80 dark:border-white/[0.06] dark:bg-white/[0.025]"
                  />
                ))}
              </div>
            ) : showNoMatches ? (
              <NoMatchesState
                query={trimmedQuery}
                mode={mode}
                detectedScript={detectedScript}
                uiLang={uiLang}
                onSelectWord={(word) => {
                  setQuery(word);
                  inputRef.current?.focus();
                }}
                onSwitchMode={setMode}
                onClear={handleClear}
              />
            ) : results.length > 0 ? (
              <>
                {trimmedQuery.split(/\s+/).filter(Boolean).length >= 3 && (
                  <MultiWordHintBanner
                    query={trimmedQuery}
                    uiLang={uiLang}
                    onSelectWord={(word) => {
                      setQuery(word);
                      inputRef.current?.focus();
                    }}
                  />
                )}

                <div
                  className={`mb-3 flex items-center justify-between px-1 text-[12px] text-zinc-500 ${isKn ? 'font-kannada' : ''
                    }`}
                >
                  <span>
                    {topMatchSummary ? (
                      <>
                        {topMatchSummary.prefix && `${topMatchSummary.prefix} `}
                        <span className="font-sans font-medium text-zinc-800 dark:text-zinc-300">
                          {topMatchSummary.shown}
                        </span>{' '}
                        {topMatchSummary.middle}{' '}
                        <span className="font-sans font-medium text-zinc-800 dark:text-zinc-300">
                          {topMatchSummary.total}
                        </span>{' '}
                        {topMatchSummary.suffix}
                      </>
                    ) : (
                      <>
                        <span className="font-sans font-medium text-zinc-800 dark:text-zinc-300">
                          {results.length}
                        </span>{' '}
                        {results.length === 1
                          ? copy.results.singleMatch
                          : copy.results.pluralMatches}
                      </>
                    )}
                  </span>
                  <span className="font-sans tabular-nums text-zinc-400 dark:text-zinc-600">
                    {durationMs < 1 ? '<1 ms' : `${durationMs.toFixed(1)} ms`}
                  </span>
                </div>

                <div className="space-y-3">
                  {results.map((entry, idx) => (
                    <ResultCard
                      key={`${entry.i}-${mode}`}
                      entry={entry}
                      index={idx}
                      uiLang={uiLang}
                      onSynonymClick={handleSynonymClick}
                    />
                  ))}
                </div>
              </>
            ) : null}
          </section>
        </main>

        {/* Minimal footer */}
        <footer className="border-t border-zinc-200/80 py-5 text-center font-sans text-[12px] text-zinc-500 transition-colors duration-200 dark:border-white/[0.05] dark:text-zinc-500">
          <p className="mx-auto max-w-3xl px-4 leading-relaxed">
            Built by{' '}
            <a
              href="https://www.linkedin.com/in/mohammed-ihaab-ibrahim-2b9242312"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-700 underline-offset-4 transition-colors hover:text-zinc-950 hover:underline focus:outline-none focus-visible:text-emerald-700 dark:text-zinc-400 dark:hover:text-zinc-100 dark:focus-visible:text-emerald-300"
            >
              Mohammed Ihaab Ibrahim
            </a>{' '}
            ·{' '}
            <a
              href="https://github.com/ihaab998"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-700 underline-offset-4 transition-colors hover:text-zinc-950 hover:underline focus:outline-none focus-visible:text-emerald-700 dark:text-zinc-400 dark:hover:text-zinc-100 dark:focus-visible:text-emerald-300"
            >
              GitHub
            </a>{' '}
            · Source: Beary Nighantu (Karnataka Beary Sahithya Academy)
          </p>
        </footer>

        <SpotlightTour
          isOpen={isTourOpen}
          stepIndex={tourStepIndex}
          uiLang={uiLang}
          onToggleLang={handleToggleUiLang}
          onStepChange={setTourStepIndex}
          onPreviewMode={setMode}
          onClose={handleCloseTour}
        />
      </div>
    </MotionConfig>
  );
}
