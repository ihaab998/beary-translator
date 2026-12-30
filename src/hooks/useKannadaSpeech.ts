import { useCallback, useEffect, useRef, useState } from 'react';

export type SpeechAvailability =
  | 'unsupported'
  | 'loading'
  | 'ready'
  | 'unavailable';

const VARIANT_SPLIT_RE = /[,/]/;
const PAREN_CONTENT_RE = /\([^)]*\)/g;
const STRAY_BRACKETS_RE = /[[\]{}]/g;
const EDGE_TRIM_RE = /^[\s,;:.]+|[\s,;:.]+$/g;
const MULTI_SPACE_RE = /\s+/g;

/**
 * Extracts and cleans the first primary Beary spelling for TTS so multi-variant
 * headwords (e.g. "ಒಲುಕುಡೊ, ಒಲುಕುರೊ") read naturally instead of repeating
 * near-identical forms back to back. Preserves ZWJ/ZWNJ for conjunct pronunciation.
 */
export function formatBearyForSpeech(raw: string): string {
  const variants = raw
    .split(VARIANT_SPLIT_RE)
    .map((part) =>
      part
        .replace(PAREN_CONTENT_RE, '')
        .replace(STRAY_BRACKETS_RE, ' ')
        .replace(MULTI_SPACE_RE, ' ')
        .replace(EDGE_TRIM_RE, ''),
    )
    .filter(Boolean);

  return variants[0] ?? '';
}

function normalizeLangTag(lang: string): string {
  return lang.replace(/_/g, '-').toLowerCase();
}

/**
 * Selects the best installed Kannada voice (preferring exact kn-IN and offline/local voices).
 * Never falls back to English or unrelated locales.
 */
function pickKannadaVoice(
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  const candidates = voices.filter((voice) => {
    const tag = normalizeLangTag(voice.lang || '');
    return tag === 'kn' || tag.startsWith('kn-');
  });

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const tagA = normalizeLangTag(a.lang || '');
    const tagB = normalizeLangTag(b.lang || '');
    const aExact = tagA === 'kn-in' ? 1 : 0;
    const bExact = tagB === 'kn-in' ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;

    const aLocal = a.localService ? 1 : 0;
    const bLocal = b.localService ? 1 : 0;
    if (aLocal !== bLocal) return bLocal - aLocal;

    return 0;
  });

  return candidates[0];
}

function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

interface KannadaSpeechState {
  availability: SpeechAvailability;
  speakingId: number | null;
  toggleSpeak: (entryId: number, bearyHeadword: string) => void;
  stop: () => void;
}

export function useKannadaSpeech(): KannadaSpeechState {
  const [availability, setAvailability] = useState<SpeechAvailability>(() =>
    isSpeechSupported() ? 'loading' : 'unsupported',
  );
  const [speakingId, setSpeakingId] = useState<number | null>(null);

  const isMountedRef = useRef(true);
  const playbackTokenRef = useRef(0);
  const speakingIdRef = useRef<number | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
    playbackTokenRef.current += 1;
    speakingIdRef.current = null;
    activeUtteranceRef.current = null;

    if (isSpeechSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancellation errors in restricted browsers.
      }
    }

    if (isMountedRef.current) {
      setSpeakingId(null);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    if (!isSpeechSupported()) {
      setAvailability('unsupported');
      return () => {
        isMountedRef.current = false;
      };
    }

    const synth = window.speechSynthesis;

    const refreshVoices = () => {
      if (!isMountedRef.current) return;
      let voices: SpeechSynthesisVoice[] = [];
      try {
        voices = synth.getVoices();
      } catch {
        setAvailability('unsupported');
        return;
      }

      if (voices.length === 0) {
        setAvailability('loading');
        return;
      }

      const match = pickKannadaVoice(voices);
      setAvailability(match ? 'ready' : 'unavailable');
    };

    refreshVoices();

    let usingEventListener = false;
    let previousOnVoicesChanged: ((this: SpeechSynthesis, ev: Event) => unknown) | null =
      null;

    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', refreshVoices);
      usingEventListener = true;
    } else {
      previousOnVoicesChanged = synth.onvoiceschanged;
      synth.onvoiceschanged = function handleVoicesChanged(ev) {
        refreshVoices();
        if (typeof previousOnVoicesChanged === 'function') {
          previousOnVoicesChanged.call(this, ev);
        }
      };
    }

    const handlePageHide = () => stop();
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stop();
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMountedRef.current = false;
      stop();

      if (usingEventListener) {
        synth.removeEventListener('voiceschanged', refreshVoices);
      } else {
        synth.onvoiceschanged = previousOnVoicesChanged;
      }

      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [stop]);

  const toggleSpeak = useCallback(
    (entryId: number, bearyHeadword: string) => {
      if (!isSpeechSupported()) {
        setAvailability('unsupported');
        return;
      }

      // Clicking the active card stops playback immediately (uses ref to avoid rapid-click races)
      if (speakingIdRef.current === entryId) {
        stop();
        return;
      }

      const text = formatBearyForSpeech(bearyHeadword);
      if (!text) return;

      const synth = window.speechSynthesis;

      // Re-check voices synchronously inside the click handler (preserves iOS Safari user gesture)
      let voices: SpeechSynthesisVoice[] = [];
      try {
        voices = synth.getVoices();
      } catch {
        setAvailability('unsupported');
        return;
      }

      if (voices.length === 0) {
        setAvailability('loading');
        return;
      }

      const matchedVoice = pickKannadaVoice(voices);
      if (!matchedVoice) {
        setAvailability('unavailable');
        return;
      }

      setAvailability('ready');

      const token = ++playbackTokenRef.current;

      try {
        synth.cancel();
      } catch {
        // Proceed with speaking even if cancel throws.
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'kn-IN';
      utterance.voice = matchedVoice;
      utterance.rate = 0.92;
      utterance.pitch = 1;

      utterance.onend = () => {
        if (token !== playbackTokenRef.current) return;
        speakingIdRef.current = null;
        activeUtteranceRef.current = null;
        if (isMountedRef.current) {
          setSpeakingId(null);
        }
      };

      utterance.onerror = (event) => {
        if (token !== playbackTokenRef.current) return;
        speakingIdRef.current = null;
        activeUtteranceRef.current = null;
        // Ignore benign cancellation/interruption events from stop or rapid card switching
        if (event.error === 'interrupted' || event.error === 'canceled') {
          if (isMountedRef.current) {
            setSpeakingId(null);
          }
          return;
        }
        if (isMountedRef.current) {
          setSpeakingId(null);
        }
      };

      speakingIdRef.current = entryId;
      activeUtteranceRef.current = utterance;
      setSpeakingId(entryId);

      // Must remain synchronous inside click handler for iOS Safari playback
      synth.speak(utterance);
    },
    [stop],
  );

  return { availability, speakingId, toggleSpeak, stop };
}
