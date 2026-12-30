import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Volume2, VolumeX } from 'lucide-react';
import {
  formatBearyForSpeech,
  type SpeechAvailability,
} from '../hooks/useKannadaSpeech';
import { UI_STRINGS, type UiLang } from '../i18n/ui';
import { getPosMeta, type DictEntry } from '../types/dictionary';

interface ResultCardProps {
  entry: DictEntry;
  index: number;
  uiLang: UiLang;
  speechAvailability: SpeechAvailability;
  isSpeaking: boolean;
  onToggleSpeak: (entryId: number, bearyHeadword: string) => void;
  onSynonymClick: (synonym: string) => void;
}

function buildCopyText(entry: DictEntry): string {
  const parts: string[] = [entry.b];
  const meanings: string[] = [];
  if (entry.k.length > 0) meanings.push(entry.k.join(', '));
  if (entry.e.length > 0) meanings.push(entry.e.join(', '));
  if (meanings.length > 0) {
    parts.push(meanings.join(' • '));
  }
  return parts.join(' — ');
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ResultCard({
  entry,
  index,
  uiLang,
  speechAvailability,
  isSpeaking,
  onToggleSpeak,
  onSynonymClick,
}: ResultCardProps) {
  const copy = UI_STRINGS[uiLang].results;
  const isKn = uiLang === 'kn';
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const ok = await copyToClipboard(buildCopyText(entry));
    if (!ok) return;

    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
    }, 1600);
  };

  const posMeta = entry.p ? getPosMeta(entry.p) : null;
  const posLabel =
    entry.p === 'ನಾ'
      ? copy.posNoun
      : entry.p === 'ಕ್ರಿ'
        ? copy.posVerb
        : posMeta?.label;
  const hasSynonyms = Array.isArray(entry.s) && entry.s.length > 0;
  const hasSpeakableBeary = formatBearyForSpeech(entry.b).length > 0;
  const showSpeechButton =
    hasSpeakableBeary && speechAvailability !== 'unsupported';
  const isSpeechDisabled = speechAvailability === 'unavailable';
  const speechLabel = isSpeechDisabled
    ? copy.noKannadaVoiceTitle
    : isSpeaking
      ? copy.stopSpeechAria
      : speechAvailability === 'loading'
        ? copy.loadingVoiceTitle
        : copy.speakBearyAria;
  const speechTitle = isSpeechDisabled
    ? copy.noKannadaVoiceTitle
    : isSpeaking
      ? copy.stopSpeechTitle
      : speechAvailability === 'loading'
        ? copy.loadingVoiceTitle
        : copy.speakBearyTitle;
  const entranceDelay = Math.min(index * 0.02, 0.14);

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.18,
        delay: entranceDelay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur-md transition-colors duration-200 hover:border-zinc-300/90 hover:shadow-[0_4px_16px_-6px_rgba(0,0,0,0.08)] sm:p-5 dark:border-white/[0.08] dark:bg-white/[0.03] dark:shadow-none dark:hover:border-white/[0.14] dark:hover:bg-white/[0.045]"
    >
      {/* Header row: Beary headword + POS badge + Speaker & Copy actions */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
          <h2 className="font-kannada min-w-0 max-w-full break-words text-[23px] font-semibold leading-snug tracking-normal text-zinc-900 sm:text-[26px] dark:text-zinc-50">
            {entry.b}
          </h2>
          {posMeta && (
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide ${posMeta.className}`}
            >
              <span className="font-kannada">{posMeta.short}</span>
              {posLabel && posLabel !== posMeta.short && (
                <>
                  <span className="opacity-45" aria-hidden="true">
                    ·
                  </span>
                  <span className={isKn ? 'font-kannada' : ''}>{posLabel}</span>
                </>
              )}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {showSpeechButton && (
            <button
              type="button"
              disabled={isSpeechDisabled}
              aria-disabled={isSpeechDisabled}
              aria-pressed={isSpeechDisabled ? undefined : isSpeaking}
              aria-label={speechLabel}
              title={speechTitle}
              onClick={() => onToggleSpeak(entry.i, entry.b)}
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 dark:focus-visible:ring-emerald-400/50 ${
                isSpeechDisabled
                  ? 'cursor-not-allowed border-zinc-200/70 bg-zinc-50/70 text-zinc-400 opacity-50 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-zinc-500'
                  : isSpeaking
                    ? 'cursor-pointer border-emerald-600/30 bg-emerald-50 text-emerald-700 active:scale-95 dark:border-emerald-400/35 dark:bg-emerald-400/[0.12] dark:text-emerald-300'
                    : 'cursor-pointer border-zinc-200/90 bg-zinc-50 text-zinc-500 hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900 active:scale-95 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/[0.16] dark:hover:bg-white/[0.08] dark:hover:text-zinc-100'
              }`}
            >
              {isSpeechDisabled ? (
                <VolumeX className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Volume2
                  className={`h-[18px] w-[18px] ${
                    isSpeaking ? 'animate-pulse' : ''
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? copy.copiedAria(entry.b) : copy.copyAria(entry.b)}
            className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-[12.5px] font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 active:scale-95 dark:focus-visible:ring-emerald-400/50 ${
              copied
                ? 'border-emerald-600/25 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/[0.12] dark:text-emerald-300'
                : 'border-zinc-200/90 bg-zinc-50 text-zinc-600 hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/[0.16] dark:hover:bg-white/[0.08] dark:hover:text-zinc-100'
            } ${isKn ? 'font-kannada' : ''}`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{copy.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{copy.copy}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Meanings */}
      <dl className="mt-4 space-y-2.5 border-t border-zinc-100 pt-3.5 dark:border-white/[0.06]">
        {entry.k.length > 0 && (
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
            <dt
              className={`w-[5.5rem] shrink-0 text-[11px] font-medium tracking-[0.06em] text-zinc-500 ${
                isKn ? 'font-kannada' : 'uppercase tracking-[0.08em]'
              }`}
            >
              {copy.kannadaLabel}
            </dt>
            <dd className="font-kannada text-[16px] leading-relaxed text-zinc-800 sm:text-[17px] dark:text-zinc-200">
              {entry.k.join(', ')}
            </dd>
          </div>
        )}

        {entry.e.length > 0 && (
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
            <dt
              className={`w-[5.5rem] shrink-0 text-[11px] font-medium tracking-[0.06em] text-zinc-500 ${
                isKn ? 'font-kannada' : 'uppercase tracking-[0.08em]'
              }`}
            >
              {copy.englishLabel}
            </dt>
            <dd className="text-[15px] leading-relaxed text-zinc-600 sm:text-[16px] dark:text-zinc-300">
              {entry.e.join(', ')}
            </dd>
          </div>
        )}
      </dl>

      {/* Synonyms */}
      {hasSynonyms && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3.5 dark:border-white/[0.06]">
          <span
            className={`mr-0.5 text-[11px] font-medium tracking-[0.06em] text-zinc-500 ${
              isKn ? 'font-kannada' : 'uppercase tracking-[0.08em]'
            }`}
          >
            {copy.synonymsLabel}
          </span>
          {entry.s!.map((synonym, synIdx) => (
            <button
              key={`${entry.i}-${synIdx}-${synonym}`}
              type="button"
              onClick={() => onSynonymClick(synonym)}
              className="font-kannada inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-zinc-200/90 bg-zinc-50 px-3.5 py-2 text-[14px] leading-snug text-zinc-800 transition-all duration-150 hover:border-emerald-600/35 hover:bg-emerald-50 hover:text-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 active:scale-95 dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-emerald-400/35 dark:hover:bg-emerald-400/[0.09] dark:hover:text-emerald-200 dark:focus-visible:ring-emerald-400/50"
            >
              {synonym}
            </button>
          ))}
        </div>
      )}
    </motion.article>
  );
}
