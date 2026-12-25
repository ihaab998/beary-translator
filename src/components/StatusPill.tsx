import { RotateCw } from 'lucide-react';
import { UI_STRINGS, type UiLang } from '../i18n/ui';
import type { DictSource, DictStatus } from '../types/dictionary';

interface StatusPillProps {
  status: DictStatus;
  wordCount: number;
  source: DictSource;
  errorMessage: string | null;
  uiLang: UiLang;
  onRetry: () => void;
}

export function StatusPill({
  status,
  wordCount,
  source,
  errorMessage,
  uiLang,
  onRetry,
}: StatusPillProps) {
  const copy = UI_STRINGS[uiLang].status;
  const isKn = uiLang === 'kn';

  if (status === 'ready') {
    const formatted = wordCount.toLocaleString('en-US');
    const sourceHint =
      source === 'cache' ? copy.sourceCacheHint : copy.sourceNetworkHint;

    return (
      <div
        role="status"
        aria-live="polite"
        title={sourceHint}
        className={`inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-zinc-200/85 bg-white/90 px-4 py-2 text-center text-[12.5px] leading-snug text-zinc-600 shadow-[0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur-md transition-colors duration-200 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:shadow-none ${isKn ? 'font-kannada' : ''
          }`}
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600 shadow-[0_0_6px_rgba(5,150,105,0.45)] dark:bg-emerald-400 dark:shadow-[0_0_8px_rgba(52,211,153,0.75)]" />
        <span>
          <span className="font-sans font-medium text-zinc-900 dark:text-zinc-200">
            {formatted}
          </span>{' '}
          {copy.readyWords(formatted).replace(`${formatted} `, '')}
          <span
            className="mx-1.5 text-zinc-300 dark:text-zinc-600"
            aria-hidden="true"
          >
            •
          </span>
          {copy.worksOffline}
        </span>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        className={`inline-flex min-h-[44px] flex-wrap items-center justify-center gap-2 rounded-full border border-rose-300/70 bg-rose-50 px-4 py-1.5 text-[12.5px] text-rose-700 backdrop-blur-md transition-colors duration-200 dark:border-rose-400/25 dark:bg-rose-400/[0.08] dark:text-rose-200 ${isKn ? 'font-kannada' : ''
          }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500 dark:bg-rose-400" />
        <span>{errorMessage || copy.errorFallback}</span>
        <button
          type="button"
          onClick={onRetry}
          className="ml-1 inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-rose-300 bg-rose-100 px-3 py-1.5 text-[12px] font-medium text-rose-800 transition-colors hover:bg-rose-200 dark:border-rose-300/25 dark:bg-rose-400/[0.12] dark:text-rose-100 dark:hover:bg-rose-400/[0.2]"
        >
          <RotateCw className="h-3 w-3" />
          {copy.retry}
        </button>
      </div>
    );
  }

  const label =
    status === 'downloading'
      ? copy.downloading
      : status === 'indexing'
        ? copy.indexing
        : copy.loadingCache;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border border-zinc-200/85 bg-white/90 px-4 py-2 text-[12.5px] text-zinc-600 shadow-[0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur-md transition-colors duration-200 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:shadow-none ${isKn ? 'font-kannada' : ''
        }`}
    >
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-400" />
      <span>{label}</span>
    </div>
  );
}
