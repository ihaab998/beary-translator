export type PartOfSpeech = 'ನಾ' | 'ಕ್ರಿ' | (string & {});

export interface DictEntry {
  /** Unique integer ID */
  i: number;
  /** Beary headword (Kannada script) */
  b: string;
  /** Kannada meanings */
  k: string[];
  /** English meanings */
  e: string[];
  /** Optional part of speech (ನಾ = Noun, ಕ್ರಿ = Verb) */
  p?: PartOfSpeech;
  /** Optional Beary synonyms */
  s?: string[];
}

export type SearchMode = 'english' | 'beary' | 'kannada';

export type DetectedScript = 'kannada' | 'latin' | 'mixed' | null;

export type DictStatus =
  | 'loading-cache'
  | 'downloading'
  | 'indexing'
  | 'ready'
  | 'error';

export type DictSource = 'cache' | 'network' | null;

export interface ModeOption {
  id: SearchMode;
  label: string;
  mobileSource: string;
  mobileTarget: string;
  placeholder: string;
  description: string;
  exampleInput: string;
  exampleOutput: string;
  exampleInputIsKannada: boolean;
}

export const MODE_OPTIONS: ModeOption[] = [
  {
    id: 'english',
    label: 'English → Beary, Kannada',
    mobileSource: 'English',
    mobileTarget: '→ Beary, Kannada',
    placeholder: 'Type an English word…',
    description:
      'Search English meanings to find Beary words and their Kannada equivalents.',
    exampleInput: 'Friend',
    exampleOutput: 'ಚಂಙ(ಞಾ)ಯಿ · ಗೆಳೆಯ',
    exampleInputIsKannada: false,
  },
  {
    id: 'beary',
    label: 'Beary → Kannada, English',
    mobileSource: 'Beary',
    mobileTarget: '→ Kannada, English',
    placeholder: 'Type a Beary word (Kannada script)…',
    description:
      'Search Beary headwords and synonyms written in Kannada script.',
    exampleInput: 'ಚಾಂದ್',
    exampleOutput: 'ಚಂದ್ರ · Moon',
    exampleInputIsKannada: true,
  },
  {
    id: 'kannada',
    label: 'Kannada → Beary, English',
    mobileSource: 'Kannada',
    mobileTarget: '→ Beary, English',
    placeholder: 'Type a Kannada word…',
    description:
      'Search Kannada meanings to find matching Beary words and English translations.',
    exampleInput: 'ಮನೆ',
    exampleOutput: 'ಅಗ · Home',
    exampleInputIsKannada: true,
  },
];

export interface SampleQuery {
  term: string;
  lang: 'Beary' | 'Kannada' | 'English';
  hint: string;
  recommendedMode: SearchMode;
  isKannada: boolean;
}

export const SAMPLE_QUERIES: SampleQuery[] = [
  {
    term: 'Friend',
    lang: 'English',
    hint: 'ಚಂಙ(ಞಾ)ಯಿ',
    recommendedMode: 'english',
    isKannada: false,
  },
  {
    term: 'Morning',
    lang: 'English',
    hint: 'ಕಾಲ್ತೆ',
    recommendedMode: 'english',
    isKannada: false,
  },
  {
    term: 'ಚಾಂದ್',
    lang: 'Beary',
    hint: 'Moon',
    recommendedMode: 'beary',
    isKannada: true,
  },
  {
    term: 'ಇಶ್ಕ್',
    lang: 'Beary',
    hint: 'Love',
    recommendedMode: 'beary',
    isKannada: true,
  },
  {
    term: 'ಮನೆ',
    lang: 'Kannada',
    hint: 'Home',
    recommendedMode: 'kannada',
    isKannada: true,
  },
];

export interface PosMeta {
  short: string;
  label: string;
  className: string;
}

export function getPosMeta(pos: string): PosMeta {
  if (pos === 'ನಾ') {
    return {
      short: 'ನಾ',
      label: 'Noun',
      className:
        'border-emerald-600/20 bg-emerald-50 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/[0.08] dark:text-emerald-300/90',
    };
  }
  if (pos === 'ಕ್ರಿ') {
    return {
      short: 'ಕ್ರಿ',
      label: 'Verb',
      className:
        'border-sky-600/20 bg-sky-50 text-sky-700 dark:border-sky-400/20 dark:bg-sky-400/[0.08] dark:text-sky-300/90',
    };
  }
  return {
    short: pos,
    label: pos,
    className:
      'border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-zinc-300',
  };
}

export type WorkerRequest =
  | { type: 'init' }
  | { type: 'search'; query: string; mode: SearchMode; queryId: number };

export type WorkerResponse =
  | { type: 'status'; status: Exclude<DictStatus, 'ready' | 'error'> }
  | { type: 'ready'; count: number; source: Exclude<DictSource, null> }
  | { type: 'error'; message: string }
  | {
    type: 'results';
    queryId: number;
    query: string;
    mode: SearchMode;
    detectedScript: DetectedScript;
    results: DictEntry[];
    total: number;
    durationMs: number;
  };
