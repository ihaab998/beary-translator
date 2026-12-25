import { motion } from 'framer-motion';
import { ArrowUpRight, SearchX } from 'lucide-react';
import { UI_STRINGS, type UiLang } from '../i18n/ui';
import {
  SAMPLE_QUERIES,
  type DetectedScript,
  type SampleQuery,
  type SearchMode,
} from '../types/dictionary';

interface InitialStateProps {
  uiLang: UiLang;
  onSelectSample: (sample: SampleQuery) => void;
}

export function InitialState({ uiLang, onSelectSample }: InitialStateProps) {
  const copy = UI_STRINGS[uiLang].samples;
  const isKn = uiLang === 'kn';

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="pt-2"
      aria-label={copy.heading}
    >
      <p
        className={`mb-3 px-1 text-[12px] font-medium text-zinc-500 ${isKn ? 'font-kannada' : 'uppercase tracking-[0.09em]'
          }`}
      >
        {copy.heading}
      </p>
      <div
        data-tour="sample-words"
        className="no-scrollbar -mx-4 flex scroll-px-4 snap-x snap-mandatory gap-2.5 overflow-x-auto pl-4 pr-4 pb-1 sm:mx-0 sm:grid sm:scroll-px-0 sm:grid-cols-5 sm:overflow-visible sm:px-0 sm:pb-0"
      >
        {SAMPLE_QUERIES.map((sample) => (
          <button
            key={`${sample.lang}-${sample.term}`}
            type="button"
            onClick={() => onSelectSample(sample)}
            className="group flex min-h-[54px] shrink-0 snap-start cursor-pointer items-center justify-between gap-2 rounded-2xl border border-zinc-200/80 bg-white px-4 py-2.5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur-md transition-all duration-200 hover:border-emerald-600/35 hover:bg-emerald-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 active:scale-[0.98] sm:min-w-0 sm:gap-1.5 sm:px-3 dark:border-white/[0.08] dark:bg-white/[0.03] dark:shadow-none dark:hover:border-emerald-400/30 dark:hover:bg-white/[0.06] dark:focus-visible:ring-emerald-400/50"
          >
            <div className="flex min-w-0 flex-col">
              <span
                className={`truncate text-[15.5px] font-medium leading-snug whitespace-nowrap text-zinc-900 group-hover:text-zinc-950 dark:text-zinc-100 dark:group-hover:text-white ${
                  sample.isKannada ? 'font-kannada' : 'font-sans'
                }`}
              >
                {sample.term}
              </span>
              <span
                className={`mt-0.5 truncate text-[11px] leading-tight whitespace-nowrap text-zinc-500 ${
                  isKn ? 'font-kannada' : ''
                }`}
              >
                {copy.langLabels[sample.lang]} ·{' '}
                <span className={sample.isKannada ? 'font-sans' : 'font-kannada'}>
                  {sample.hint}
                </span>
              </span>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-400 transition-colors group-hover:text-emerald-600 dark:text-zinc-600 dark:group-hover:text-emerald-300" />
          </button>
        ))}
      </div>
    </motion.section>
  );
}

const KANNADA_RE = /[\u0C80-\u0CFF]/;
const EDGE_PUNCT_RE = /^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu;
const MAX_WORD_CHIPS = 10;

function extractUniqueWords(query: string): string[] {
  const tokens = query.trim().split(/\s+/).filter(Boolean);
  const seen = new Set<string>();
  const words: string[] = [];

  for (const raw of tokens) {
    const cleaned = raw.replace(EDGE_PUNCT_RE, '') || raw;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      words.push(cleaned);
    }
  }
  return words;
}

interface MultiWordHintBannerProps {
  query: string;
  uiLang: UiLang;
  onSelectWord: (word: string) => void;
}

export function MultiWordHintBanner({
  query,
  uiLang,
  onSelectWord,
}: MultiWordHintBannerProps) {
  const emptyCopy = UI_STRINGS[uiLang].empty;
  const isKn = uiLang === 'kn';
  const wordChips = extractUniqueWords(query).slice(0, MAX_WORD_CHIPS);

  if (wordChips.length < 3) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className={`mb-3 rounded-2xl border border-zinc-200/80 bg-white/90 px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur-md transition-colors duration-200 dark:border-white/[0.08] dark:bg-white/[0.03] dark:shadow-none ${
        isKn ? 'font-kannada' : ''
      }`}
    >
      <p className="text-[12.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
        {emptyCopy.partialMultiWordHint}
      </p>
      <div
        className="mt-2.5 flex flex-wrap gap-2"
        aria-label={emptyCopy.multiWordAria}
      >
        {wordChips.map((word) => (
          <button
            key={word.toLowerCase()}
            type="button"
            onClick={() => onSelectWord(word)}
            className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-zinc-200/90 bg-zinc-50 px-3.5 py-2 text-[13px] font-medium text-zinc-800 transition-all duration-150 hover:border-emerald-600/35 hover:bg-emerald-50 hover:text-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 active:scale-95 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-emerald-400/35 dark:hover:bg-emerald-400/[0.1] dark:hover:text-emerald-200 dark:focus-visible:ring-emerald-400/50 ${
              KANNADA_RE.test(word) ? 'font-kannada' : 'font-sans'
            }`}
          >
            {word}
          </button>
        ))}
      </div>
    </motion.div>
  );
}

interface NoMatchesStateProps {
  query: string;
  mode: SearchMode;
  detectedScript: DetectedScript;
  uiLang: UiLang;
  onSelectWord: (word: string) => void;
  onSwitchMode: (mode: SearchMode) => void;
  onClear: () => void;
}

export function NoMatchesState({
  query,
  mode,
  detectedScript,
  uiLang,
  onSelectWord,
  onSwitchMode,
  onClear,
}: NoMatchesStateProps) {
  const copy = UI_STRINGS[uiLang];
  const emptyCopy = copy.empty;
  const isKn = uiLang === 'kn';
  const activeModeLabel = copy.modes[mode].label;

  const rawWordCount = query.trim().split(/\s+/).filter(Boolean).length;
  const isMultiWordQuery = rawWordCount >= 3;
  const wordChips = isMultiWordQuery
    ? extractUniqueWords(query).slice(0, MAX_WORD_CHIPS)
    : [];

  const hintParts = emptyCopy.singleHint(query, activeModeLabel);

  // Suggest the most relevant alternate mode based on script mismatch
  const suggestedModes: SearchMode[] =
    detectedScript === 'kannada' && mode === 'english'
      ? ['beary', 'kannada']
      : detectedScript === 'latin' && mode !== 'english'
        ? ['english']
        : mode === 'beary'
          ? ['kannada']
          : mode === 'kannada'
            ? ['beary']
            : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className={`flex flex-col items-center rounded-2xl border border-zinc-200/80 bg-white px-6 py-12 text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur-md transition-colors duration-200 dark:border-white/[0.07] dark:bg-white/[0.025] dark:shadow-none ${isKn ? 'font-kannada' : ''
        }`}
    >
      <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-2xl border border-zinc-200/80 bg-zinc-50 text-zinc-500 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-400">
        <SearchX className="h-5 w-5" />
      </div>
      <h2 className="text-[16px] font-medium text-zinc-900 dark:text-zinc-100">
        {emptyCopy.title}
      </h2>
      {isMultiWordQuery ? (
        <>
          <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            {emptyCopy.multiWordHint}
          </p>

          <div
            className="mt-4 flex max-w-lg flex-wrap items-center justify-center gap-2"
            aria-label={emptyCopy.multiWordAria}
          >
            {wordChips.map((word) => (
              <button
                key={word.toLowerCase()}
                type="button"
                onClick={() => onSelectWord(word)}
                className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-zinc-200/90 bg-zinc-50 px-4 py-2 text-[13.5px] font-medium text-zinc-800 transition-all duration-150 hover:border-emerald-600/35 hover:bg-emerald-50 hover:text-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 active:scale-95 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-emerald-400/35 dark:hover:bg-emerald-400/[0.1] dark:hover:text-emerald-200 dark:focus-visible:ring-emerald-400/50 ${KANNADA_RE.test(word) ? 'font-kannada' : 'font-sans'
                  }`}
              >
                {word}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
          {isKn ? (
            <>
              <span className="font-medium text-zinc-900 dark:text-zinc-200">
                {hintParts.modeLabel}
              </span>{' '}
              {hintParts.between}{' '}
              <span className="font-kannada break-all font-medium text-zinc-900 dark:text-zinc-200">
                “{hintParts.query}”
              </span>
              {hintParts.after}
            </>
          ) : (
            <>
              {hintParts.beforeQuery && `${hintParts.beforeQuery} `}
              <span className="font-kannada break-all font-medium text-zinc-900 dark:text-zinc-200">
                “{hintParts.query}”
              </span>{' '}
              {hintParts.between}{' '}
              <span className="font-medium text-zinc-900 dark:text-zinc-200">
                {hintParts.modeLabel}
              </span>
              {hintParts.after}
            </>
          )}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {suggestedModes.map((targetMode) => (
          <button
            key={targetMode}
            type="button"
            onClick={() => onSwitchMode(targetMode)}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-emerald-600/25 bg-emerald-50 px-4 py-2 text-[13.5px] font-medium text-emerald-700 transition-colors hover:border-emerald-600/40 hover:bg-emerald-100/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 dark:border-emerald-400/25 dark:bg-emerald-400/[0.1] dark:text-emerald-200 dark:hover:border-emerald-400/40 dark:hover:bg-emerald-400/[0.16] dark:focus-visible:ring-emerald-400/50"
          >
            {emptyCopy.tryMode(copy.modes[targetMode].label)}
          </button>
        ))}
        <button
          type="button"
          onClick={onClear}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-zinc-200/90 bg-zinc-50 px-4 py-2 text-[13.5px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white dark:focus-visible:ring-emerald-400/50"
        >
          {emptyCopy.clearSearch}
        </button>
      </div>
    </motion.div>
  );
}
