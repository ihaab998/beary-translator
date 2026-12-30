import type { SearchMode } from '../types/dictionary';

export type UiLang = 'en' | 'kn';

export interface LocalizedModeCopy {
  label: string;
  mobileSource: string;
  mobileTarget: string;
  placeholder: string;
  description: string;
}

export interface LocalizedTourStep {
  title: string;
  message: string;
}

export interface UiStrings {
  htmlLang: 'en' | 'kn';
  pageTitle: string;
  appTitle: string;
  howToUse: string;
  langToggleAria: string;
  theme: {
    labels: Record<'system' | 'light' | 'dark', string>;
    aria: (current: string, next: string) => string;
  };
  status: {
    loadingCache: string;
    downloading: string;
    indexing: string;
    readyWords: (formattedCount: string) => string;
    worksOffline: string;
    sourceCacheHint: string;
    sourceNetworkHint: string;
    errorFallback: string;
    retry: string;
  };
  modes: Record<SearchMode, LocalizedModeCopy>;
  search: {
    clearAria: string;
  };
  samples: {
    heading: string;
    langLabels: Record<'English' | 'Beary' | 'Kannada', string>;
  };
  results: {
    topOfTotal: (shown: number, total: number) => {
      prefix: string;
      shown: number;
      middle: string;
      total: number;
      suffix: string;
    };
    singleMatch: string;
    pluralMatches: string;
    kannadaLabel: string;
    englishLabel: string;
    synonymsLabel: string;
    copy: string;
    copied: string;
    copyAria: (word: string) => string;
    copiedAria: (word: string) => string;
    speakBearyAria: string;
    speakBearyTitle: string;
    stopSpeechAria: string;
    stopSpeechTitle: string;
    noKannadaVoiceTitle: string;
    loadingVoiceTitle: string;
    posNoun: string;
    posVerb: string;
  };
  empty: {
    title: string;
    singleHint: (query: string, modeLabel: string) => {
      beforeQuery: string;
      query: string;
      between: string;
      modeLabel: string;
      after: string;
    };
    multiWordHint: string;
    partialMultiWordHint: string;
    multiWordAria: string;
    tryMode: (modeLabel: string) => string;
    clearSearch: string;
  };
  tour: {
    stepOf: (current: number, total: number) => string;
    skip: string;
    back: string;
    next: string;
    done: string;
    switchActionToKn: string;
    switchActionToEn: string;
    steps: {
      langToggle: LocalizedTourStep;
      modeEnglish: LocalizedTourStep;
      modeBeary: LocalizedTourStep;
      modeKannada: LocalizedTourStep;
      searchBar: LocalizedTourStep;
      sampleWords: LocalizedTourStep;
    };
  };
}

export const UI_STRINGS: Record<UiLang, UiStrings> = {
  en: {
    htmlLang: 'en',
    pageTitle: 'Beary Word Translator — Beary · Kannada · English',
    appTitle: 'Beary Word Translator',
    howToUse: 'How to use',
    langToggleAria: 'Switch website language between English and Kannada',
    theme: {
      labels: {
        system: 'Auto',
        light: 'Light',
        dark: 'Dark',
      },
      aria: (current, next) =>
        `Theme: ${current}. Click to switch to ${next}.`,
    },
    status: {
      loadingCache: 'Checking offline cache…',
      downloading: 'Downloading dictionary…',
      indexing: 'Building offline index…',
      readyWords: (count) => `${count} words ready`,
      worksOffline: 'Works offline',
      sourceCacheHint: 'Loaded instantly from local IndexedDB cache',
      sourceNetworkHint: 'Saved locally for instant offline access',
      errorFallback: 'Failed to load dictionary',
      retry: 'Retry',
    },
    modes: {
      english: {
        label: 'English → Beary, Kannada',
        mobileSource: 'English',
        mobileTarget: '→ Beary, Kannada',
        placeholder: 'Type an English word…',
        description:
          'Search English meanings to find Beary words and their Kannada equivalents.',
      },
      beary: {
        label: 'Beary → Kannada, English',
        mobileSource: 'Beary',
        mobileTarget: '→ Kannada, English',
        placeholder: 'Type a Beary word (Kannada script)…',
        description:
          'Search Beary headwords and synonyms written in Kannada script.',
      },
      kannada: {
        label: 'Kannada → Beary, English',
        mobileSource: 'Kannada',
        mobileTarget: '→ Beary, English',
        placeholder: 'Type a Kannada word…',
        description:
          'Search Kannada meanings to find matching Beary words and English translations.',
      },
    },
    search: {
      clearAria: 'Clear search',
    },
    samples: {
      heading: 'Try a word',
      langLabels: {
        English: 'English',
        Beary: 'Beary',
        Kannada: 'Kannada',
      },
    },
    results: {
      topOfTotal: (shown, total) => ({
        prefix: 'Top',
        shown,
        middle: 'of',
        total,
        suffix: 'matches',
      }),
      singleMatch: 'match',
      pluralMatches: 'matches',
      kannadaLabel: 'Kannada',
      englishLabel: 'English',
      synonymsLabel: 'Synonyms',
      copy: 'Copy',
      copied: 'Copied',
      copyAria: (word) => `Copy ${word}`,
      copiedAria: (word) => `Copied ${word}`,
      speakBearyAria: 'Read Beary word aloud (Kannada voice)',
      speakBearyTitle: 'Read Beary word aloud (Kannada voice)',
      stopSpeechAria: 'Stop reading Beary word',
      stopSpeechTitle: 'Stop reading',
      noKannadaVoiceTitle:
        "Kannada voice isn't available in this browser — try Microsoft Edge or Chrome on Android",
      loadingVoiceTitle: 'Checking available voices…',
      posNoun: 'Noun',
      posVerb: 'Verb',
    },
    empty: {
      title: 'No matches found',
      singleHint: (query, modeLabel) => ({
        beforeQuery: 'No entries matched',
        query,
        between: 'in',
        modeLabel,
        after: '. Try checking the spelling or switching direction below.',
      }),
      multiWordHint:
        'Beary Word Translator currently supports single words and short phrases. Try searching one word at a time.',
      partialMultiWordHint:
        'Showing partial matches. For best results, search one word at a time:',
      multiWordAria: 'Search an individual word',
      tryMode: (modeLabel) => `Try ${modeLabel}`,
      clearSearch: 'Clear search',
    },
    tour: {
      stepOf: (current, total) => `Step ${current} of ${total}`,
      skip: 'Skip',
      back: 'Back',
      next: 'Next',
      done: 'Done',
      switchActionToKn: 'Preview in ಕನ್ನಡ',
      switchActionToEn: 'Switch to English',
      steps: {
        langToggle: {
          title: 'Switch Website Language',
          message:
            'Tap this button anytime to translate the entire website—including menus, labels, and this guide—between English and Kannada.',
        },
        modeEnglish: {
          title: 'English → Beary, Kannada',
          message:
            'Select this tab to type an English word and instantly see its Beary and Kannada translations. Example: type "Friend".',
        },
        modeBeary: {
          title: 'Beary → Kannada, English',
          message:
            'Switch here to search Beary words and synonyms written in Kannada script to get Kannada and English meanings.',
        },
        modeKannada: {
          title: 'Kannada → Beary, English',
          message:
            'Use this tab when typing in Kannada to find the matching Beary word and English translation.',
        },
        searchBar: {
          title: 'Instant Search',
          message:
            'Search one word or a short phrase at a time—results appear immediately with typo tolerance, and it works offline. Press "/" anytime to jump here.',
        },
        sampleWords: {
          title: 'Quick Examples',
          message:
            'Not sure what to search? Tap any of these sample words to try the translator in one click.',
        },
      },
    },
  },
  kn: {
    htmlLang: 'kn',
    pageTitle: 'ಬ್ಯಾರಿ ಪದ ಅನುವಾದಕ — ಬ್ಯಾರಿ · ಕನ್ನಡ · ಇಂಗ್ಲಿಷ್',
    appTitle: 'ಬ್ಯಾರಿ ಪದ ಅನುವಾದಕ',
    howToUse: 'ಬಳಸುವ ವಿಧಾನ',
    langToggleAria: 'ವೆಬ್‌ಸೈಟ್ ಭಾಷೆಯನ್ನು ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಕನ್ನಡದ ನಡುವೆ ಬದಲಿಸಿ',
    theme: {
      labels: {
        system: 'ಸ್ವಯಂ',
        light: 'ಬೆಳಕು',
        dark: 'ಕತ್ತಲೆ',
      },
      aria: (current, next) =>
        `ಥೀಮ್: ${current}. ${next} ಗೆ ಬದಲಿಸಲು ಕ್ಲಿಕ್ ಮಾಡಿ.`,
    },
    status: {
      loadingCache: 'ಆಫ್‌ಲೈನ್ ಕ್ಯಾಶ್ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…',
      downloading: 'ನಿಘಂಟು ಡೌನ್‌ಲೋಡ್ ಆಗುತ್ತಿದೆ…',
      indexing: 'ಹುಡುಕಾಟ ಸೂಚಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ…',
      readyWords: (count) => `${count} ಪದಗಳು ಸಿದ್ಧ`,
      worksOffline: 'ಆಫ್‌ಲೈನ್‌ನಲ್ಲೂ ಲಭ್ಯ',
      sourceCacheHint: 'ಸ್ಥಳೀಯ IndexedDB ಕ್ಯಾಶ್‌ನಿಂದ ತಕ್ಷಣ ಲೋಡ್ ಆಗಿದೆ',
      sourceNetworkHint: 'ಆಫ್‌ಲೈನ್ ಬಳಕೆಗಾಗಿ ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ',
      errorFallback: 'ನಿಘಂಟು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',
      retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    },
    modes: {
      english: {
        label: 'ಇಂಗ್ಲಿಷ್ → ಬ್ಯಾರಿ, ಕನ್ನಡ',
        mobileSource: 'ಇಂಗ್ಲಿಷ್',
        mobileTarget: '→ ಬ್ಯಾರಿ, ಕನ್ನಡ',
        placeholder: 'ಇಂಗ್ಲಿಷ್ ಪದವನ್ನು ಟೈಪ್ ಮಾಡಿ…',
        description:
          'ಬ್ಯಾರಿ ಮತ್ತು ಕನ್ನಡ ಅರ್ಥಗಳನ್ನು ಪಡೆಯಲು ಇಂಗ್ಲಿಷ್ ಪದವನ್ನು ಹುಡುಕಿ.',
      },
      beary: {
        label: 'ಬ್ಯಾರಿ → ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್',
        mobileSource: 'ಬ್ಯಾರಿ',
        mobileTarget: '→ ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್',
        placeholder: 'ಬ್ಯಾರಿ ಪದವನ್ನು ಟೈಪ್ ಮಾಡಿ (ಕನ್ನಡ ಲಿಪಿ)…',
        description:
          'ಕನ್ನಡ ಲಿಪಿಯಲ್ಲಿರುವ ಬ್ಯಾರಿ ಪದಗಳು ಮತ್ತು ಸಮಾನಾರ್ಥಕಗಳನ್ನು ಹುಡುಕಿ.',
      },
      kannada: {
        label: 'ಕನ್ನಡ → ಬ್ಯಾರಿ, ಇಂಗ್ಲಿಷ್',
        mobileSource: 'ಕನ್ನಡ',
        mobileTarget: '→ ಬ್ಯಾರಿ, ಇಂಗ್ಲಿಷ್',
        placeholder: 'ಕನ್ನಡ ಪದವನ್ನು ಟೈಪ್ ಮಾಡಿ…',
        description:
          'ಬ್ಯಾರಿ ಪದಗಳು ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಅರ್ಥಗಳನ್ನು ಪಡೆಯಲು ಕನ್ನಡ ಪದವನ್ನು ಹುಡುಕಿ.',
      },
    },
    search: {
      clearAria: 'ಹುಡುಕಾಟ ತೆರವುಗೊಳಿಸಿ',
    },
    samples: {
      heading: 'ಒಂದು ಪದ ಪ್ರಯತ್ನಿಸಿ',
      langLabels: {
        English: 'ಇಂಗ್ಲಿಷ್',
        Beary: 'ಬ್ಯಾರಿ',
        Kannada: 'ಕನ್ನಡ',
      },
    },
    results: {
      topOfTotal: (shown, total) => ({
        prefix: '',
        shown: total,
        middle: 'ರಲ್ಲಿ ಮೊದಲ',
        total: shown,
        suffix: 'ಫಲಿತಾಂಶಗಳು',
      }),
      singleMatch: 'ಫಲಿತಾಂಶ',
      pluralMatches: 'ಫಲಿತಾಂಶಗಳು',
      kannadaLabel: 'ಕನ್ನಡ',
      englishLabel: 'ಇಂಗ್ಲಿಷ್',
      synonymsLabel: 'ಸಮಾನಾರ್ಥಕ',
      copy: 'ಕಾಪಿ',
      copied: 'ಕಾಪಿಯಾಗಿದೆ',
      copyAria: (word) => `${word} ಕಾಪಿ ಮಾಡಿ`,
      copiedAria: (word) => `${word} ಕಾಪಿಯಾಗಿದೆ`,
      speakBearyAria: 'ಬ್ಯಾರಿ ಪದವನ್ನು ಕೇಳಿ (ಕನ್ನಡ ಧ್ವನಿ)',
      speakBearyTitle: 'ಬ್ಯಾರಿ ಪದವನ್ನು ಕೇಳಿ (ಕನ್ನಡ ಧ್ವನಿ)',
      stopSpeechAria: 'ಬ್ಯಾರಿ ಪದ ಓದುವುದನ್ನು ನಿಲ್ಲಿಸಿ',
      stopSpeechTitle: 'ಓದುವುದನ್ನು ನಿಲ್ಲಿಸಿ',
      noKannadaVoiceTitle:
        'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ — Microsoft Edge ಅಥವಾ Android ನಲ್ಲಿ Chrome ಪ್ರಯತ್ನಿಸಿ',
      loadingVoiceTitle: 'ಧ್ವನಿಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…',
      posNoun: 'ನಾಮಪದ',
      posVerb: 'ಕ್ರಿಯಾಪದ',
    },
    empty: {
      title: 'ಯಾವುದೇ ಫಲಿತಾಂಶಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
      singleHint: (query, modeLabel) => ({
        beforeQuery: '',
        query,
        between: 'ನಲ್ಲಿ',
        modeLabel,
        after: 'ಗೆ ಪದಗಳು ಸಿಗಲಿಲ್ಲ. ಕಾಗುಣಿತ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಕೆಳಗೆ ವಿಭಾಗ ಬದಲಿಸಿ.',
      }),
      multiWordHint:
        'ಬ್ಯಾರಿ ಪದ ಅನುವಾದಕವು ಸದ್ಯಕ್ಕೆ ಒಂದೇ ಪದಗಳು ಮತ್ತು ಸಣ್ಣ ಪದಗುಚ್ಛಗಳನ್ನು ಮಾತ್ರ ಬೆಂಬಲಿಸುತ್ತದೆ. ದಯವಿಟ್ಟು ಒಮ್ಮೆಗೆ ಒಂದು ಪದವನ್ನು ಹುಡುಕಿ.',
      partialMultiWordHint:
        'ಭಾಗಶಃ ಫಲಿತಾಂಶಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ. ಉತ್ತಮ ಫಲಿತಾಂಶಕ್ಕಾಗಿ ಒಮ್ಮೆಗೆ ಒಂದು ಪದವನ್ನು ಹುಡುಕಿ:',
      multiWordAria: 'ಒಂದೊಂದು ಪದವನ್ನು ಹುಡುಕಿ',
      tryMode: (modeLabel) => `${modeLabel} ಪ್ರಯತ್ನಿಸಿ`,
      clearSearch: 'ತೆರವುಗೊಳಿಸಿ',
    },
    tour: {
      stepOf: (current, total) => `ಹಂತ ${current} / ${total}`,
      skip: 'ಬಿಟ್ಟುಬಿಡಿ',
      back: 'ಹಿಂದೆ',
      next: 'ಮುಂದೆ',
      done: 'ಮುಗಿಯಿತು',
      switchActionToKn: 'ಕನ್ನಡದಲ್ಲಿ ನೋಡಿ',
      switchActionToEn: 'Switch to English',
      steps: {
        langToggle: {
          title: 'ವೆಬ್‌ಸೈಟ್ ಭಾಷೆ ಬದಲಿಸಿ',
          message:
            'ಮೆನುಗಳು, ಹೆಸರುಗಳು ಮತ್ತು ಈ ಮಾರ್ಗದರ್ಶಿಯನ್ನು ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಕನ್ನಡದ ನಡುವೆ ಬದಲಿಸಲು ಯಾವಾಗ ಬೇಕಾದರೂ ಈ ಬಟನ್ ಒತ್ತಿ.',
        },
        modeEnglish: {
          title: 'ಇಂಗ್ಲಿಷ್ → ಬ್ಯಾರಿ, ಕನ್ನಡ',
          message:
            'ಇಂಗ್ಲಿಷ್ ಪದವನ್ನು ಟೈಪ್ ಮಾಡಿ ಅದರ ಬ್ಯಾರಿ ಮತ್ತು ಕನ್ನಡ ಅರ್ಥಗಳನ್ನು ತಕ್ಷಣ ನೋಡಲು ಈ ಟ್ಯಾಬ್ ಆಯ್ಕೆ ಮಾಡಿ. ಉದಾಹರಣೆ: "Friend".',
        },
        modeBeary: {
          title: 'ಬ್ಯಾರಿ → ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್',
          message:
            'ಕನ್ನಡ ಲಿಪಿಯಲ್ಲಿರುವ ಬ್ಯಾರಿ ಪದಗಳು ಮತ್ತು ಸಮಾನಾರ್ಥಕಗಳನ್ನು ಹುಡುಕಿ ಕನ್ನಡ ಹಾಗೂ ಇಂಗ್ಲಿಷ್ ಅರ್ಥಗಳನ್ನು ಪಡೆಯಲು ಇಲ್ಲಿ ಕ್ಲಿಕ್ ಮಾಡಿ.',
        },
        modeKannada: {
          title: 'ಕನ್ನಡ → ಬ್ಯಾರಿ, ಇಂಗ್ಲಿಷ್',
          message:
            'ಕನ್ನಡ ಪದಕ್ಕೆ ಸರಿಹೊಂದುವ ಬ್ಯಾರಿ ಪದ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಅನುವಾದವನ್ನು ಹುಡುಕಲು ಈ ಟ್ಯಾಬ್ ಬಳಸಿ.',
        },
        searchBar: {
          title: 'ತಕ್ಷಣ ಹುಡುಕಾಟ',
          message:
            'ಒಮ್ಮೆಗೆ ಒಂದು ಪದ ಅಥವಾ ಸಣ್ಣ ಪದಗುಚ್ಛವನ್ನು ಹುಡುಕಿ—ಸಣ್ಣ ತಪ್ಪುಗಳಿದ್ದರೂ ಫಲಿತಾಂಶಗಳು ತಕ್ಷಣ ಬರುತ್ತವೆ ಮತ್ತು ಆಫ್‌ಲೈನ್‌ನಲ್ಲೂ ಕೆಲಸ ಮಾಡುತ್ತದೆ. "/" ಒತ್ತಿ ನೇರವಾಗಿ ಇಲ್ಲಿಗೆ ಬನ್ನಿ.',
        },
        sampleWords: {
          title: 'ತ್ವರಿತ ಉದಾಹರಣೆಗಳು',
          message:
            'ಏನನ್ನು ಹುಡುಕಬೇಕೆಂದು ಗೊಂದಲವಿದೆಯೇ? ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಪ್ರಯತ್ನಿಸಲು ಈ ಯಾವುದೇ ಪದವನ್ನು ಒತ್ತಿ.',
        },
      },
    },
  },
};
