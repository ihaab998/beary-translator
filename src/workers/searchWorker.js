import MiniSearch from 'minisearch';
import { del, get, set } from 'idb-keyval';

const CACHE_KEY = 'beary_dict_v5';
const LEGACY_CACHE_KEYS = [
  'beary_dict_v1',
  'beary_dict_v2',
  'beary_dict_v3',
  'beary_dict_v4',
];
const DICT_URL = '/dict.v5.min.json';
const MAX_RESULTS = 30;

const NORMALIZE_RE = /[\u200D\u200C()]/g;
const VARIANT_SPLIT_RE = /[,/]/;
const KANNADA_RE = /[\u0C80-\u0CFF]/;
const LATIN_RE = /[a-z0-9]/i;

const DEFAULT_BOOST = {
  b: 3,
  k: 2,
  e: 2,
  s: 1.5,
};

/**
 * Normalizes text for indexing and searching by stripping ZWJ/ZWNJ,
 * parentheses, and lowercasing while keeping display text untouched.
 * @param {string} value
 * @returns {string}
 */
function normalizeText(value) {
  return value.replace(NORMALIZE_RE, '').toLowerCase().trim();
}

/**
 * Detects script family for Auto mode field prioritization.
 * @param {string} query
 * @returns {'kannada' | 'latin' | 'mixed' | null}
 */
function detectScript(query) {
  if (!query) return null;
  const hasKannada = KANNADA_RE.test(query);
  const hasLatin = LATIN_RE.test(query);
  if (hasKannada && hasLatin) return 'mixed';
  if (hasKannada) return 'kannada';
  if (hasLatin) return 'latin';
  return null;
}

/**
 * Resolves MiniSearch fields, boosts, and exact-match priority order for the chosen mode.
 * @param {'english' | 'beary' | 'kannada'} mode
 */
function getSearchConfig(mode) {
  if (mode === 'beary') {
    return {
      fields: ['b', 's'],
      boost: { b: DEFAULT_BOOST.b, s: DEFAULT_BOOST.s },
      exactOrder: ['b', 's'],
    };
  }
  if (mode === 'kannada') {
    return {
      fields: ['k'],
      boost: { k: DEFAULT_BOOST.k },
      exactOrder: ['k'],
    };
  }
  return {
    fields: ['e'],
    boost: { e: DEFAULT_BOOST.e },
    exactOrder: ['e'],
  };
}

/** @type {MiniSearch | null} */
let miniSearch = null;
/** @type {Map<number, any>} */
let entryMap = new Map();
/** @type {Map<number, any>} */
let normalizedMap = new Map();
/** @type {Array<{ i: number, b: string[], bLen: number, k: string[], e: string[], s: string[], p: string, hasPos: number, eTotalLen: number, kKey: string, eKey: string, kSetSize: number, eSetSize: number, eContentWords: Set<string> }>} */
let normalizedIndex = [];
let isInitializing = false;
let isReady = false;
/** @type {{ query: string, mode: 'english' | 'beary' | 'kannada', queryId: number } | null} */
let pendingSearch = null;

/**
 * Posts a typed message to the main thread.
 * @param {Record<string, any>} message
 */
function emit(message) {
  self.postMessage(message);
}

/**
 * Validates dictionary payload before caching/indexing.
 * @param {unknown} data
 * @returns {Array<any>}
 */
function validateEntries(data) {
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Dictionary data is empty or invalid.');
  }
  return data;
}

const EN_STOP_WORDS = new Set([
  'a', 'an', 'the', 'of', 'to', 'is', 'are', 'who', 'from',
  'on', 'in', 'at', 'for', 'or', 'and', 'be', 'what',
]);
const EN_WORD_RE = /[a-z]+/g;

/**
 * Extracts normalized English content words (length > 1, excluding common stop words).
 * @param {string[]} normEList
 * @returns {Set<string>}
 */
function extractContentWords(normEList) {
  const words = new Set();
  for (let i = 0; i < normEList.length; i++) {
    const matches = normEList[i].match(EN_WORD_RE);
    if (!matches) continue;
    for (let j = 0; j < matches.length; j++) {
      const word = matches[j];
      if (word.length > 1 && !EN_STOP_WORDS.has(word)) {
        words.add(word);
      }
    }
  }
  return words;
}

/**
 * Checks whether two content-word sets share at least one word.
 * @param {Set<string>} a
 * @param {Set<string>} b
 * @returns {boolean}
 */
function sharesContentWord(a, b) {
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  for (const word of smaller) {
    if (larger.has(word)) return true;
  }
  return false;
}

/**
 * Computes Levenshtein edit distance between two strings (already ZWJ/ZWNJ-stripped),
 * returning maxDist + 1 early if length difference already exceeds maxDist.
 * @param {string} a
 * @param {string} b
 * @param {number} maxDist
 * @returns {number}
 */
function levenshteinBounded(a, b, maxDist) {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[n];
}

/**
 * Returns true when two entries are compatible near-identical cross-referenced
 * spelling variants that should collapse into a single card in en/kn modes.
 * @param {any} a
 * @param {any} b
 * @returns {boolean}
 */
function shouldCollapseVariants(a, b) {
  // Compatible part of speech: exact match, or at least one side omits p
  if (a.p && b.p && a.p !== b.p) return false;

  const kIdentical = a.kKey === b.kKey;
  const eIdentical = a.eKey === b.eKey;

  const equivalentMeaning =
    (kIdentical && eIdentical) ||
    (a.kKey !== '' &&
      kIdentical &&
      a.eSetSize === b.eSetSize &&
      sharesContentWord(a.eContentWords, b.eContentWords)) ||
    (a.eKey !== '' && eIdentical && a.kSetSize === b.kSetSize);

  if (!equivalentMeaning) return false;

  const hasCrossRef =
    a.b.some((v) => b.s.includes(v)) || b.b.some((v) => a.s.includes(v));
  if (!hasCrossRef) return false;

  const primaryA = a.b[0] ?? '';
  const primaryB = b.b[0] ?? '';
  const maxLen = Math.max(primaryA.length, primaryB.length);
  if (maxLen === 0) return false;

  const dist = levenshteinBounded(primaryA, primaryB, 2);
  if (dist > 2) return false;

  return 1 - dist / maxLen >= 0.75;
}

/**
 * Merges alternate headwords and synonyms from a collapsed entry into the kept card's
 * synonym list without duplicating variants or mutating cached entryMap objects.
 * @param {any} keptEntry
 * @param {string[]} keptNormB
 * @param {any} duplicateEntry
 * @returns {any}
 */
function mergeCollapsedEntry(keptEntry, keptNormB, duplicateEntry) {
  const excludedNorm = new Set(keptNormB);
  const seenNorm = new Set();
  const merged = [];

  const pushUnique = (raw) => {
    if (typeof raw !== 'string') return;
    const trimmed = raw.trim();
    if (!trimmed) return;
    const norm = normalizeText(trimmed);
    if (!norm || excludedNorm.has(norm) || seenNorm.has(norm)) return;
    seenNorm.add(norm);
    merged.push(trimmed);
  };

  if (Array.isArray(keptEntry.s)) {
    for (let i = 0; i < keptEntry.s.length; i++) pushUnique(keptEntry.s[i]);
  }
  if (typeof duplicateEntry.b === 'string') {
    const dupVariants = duplicateEntry.b.split(VARIANT_SPLIT_RE);
    for (let i = 0; i < dupVariants.length; i++) pushUnique(dupVariants[i]);
  }
  if (Array.isArray(duplicateEntry.s)) {
    for (let i = 0; i < duplicateEntry.s.length; i++) pushUnique(duplicateEntry.s[i]);
  }

  return merged.length > 0 ? { ...keptEntry, s: merged } : keptEntry;
}

/**
 * Builds the MiniSearch index and fast exact-match lookup array.
 * @param {Array<any>} entries
 */
function buildIndex(entries) {
  const nextEntryMap = new Map();
  const nextNormalizedMap = new Map();
  const nextNormalized = new Array(entries.length);
  const docs = new Array(entries.length);

  for (let idx = 0; idx < entries.length; idx++) {
    const entry = entries[idx];
    const normBList =
      typeof entry.b === 'string'
        ? entry.b.split(VARIANT_SPLIT_RE).map(normalizeText).filter(Boolean)
        : [];
    const normK = Array.isArray(entry.k) ? entry.k.map(normalizeText).filter(Boolean) : [];
    const normE = Array.isArray(entry.e) ? entry.e.map(normalizeText).filter(Boolean) : [];
    const normS = Array.isArray(entry.s) ? entry.s.map(normalizeText).filter(Boolean) : [];
    const pos = typeof entry.p === 'string' ? entry.p.trim() : '';
    const uniqueK = Array.from(new Set(normK));
    const uniqueE = Array.from(new Set(normE));
    const kKey = uniqueK.slice().sort().join('\u0001');
    const eKey = uniqueE.slice().sort().join('\u0001');
    const eTotalLen = normE.reduce((sum, s) => sum + s.length, 0);

    const normRecord = {
      i: entry.i,
      b: normBList,
      bLen: normBList[0]?.length ?? 0,
      k: normK,
      e: normE,
      s: normS,
      p: pos,
      hasPos: pos ? 1 : 0,
      eTotalLen,
      kKey,
      eKey,
      kSetSize: uniqueK.length,
      eSetSize: uniqueE.length,
      eContentWords: extractContentWords(normE),
    };

    nextEntryMap.set(entry.i, entry);
    nextNormalizedMap.set(entry.i, normRecord);
    nextNormalized[idx] = normRecord;
    docs[idx] = {
      i: entry.i,
      b: normBList.join(' '),
      k: normK.join(' '),
      e: normE.join(' '),
      s: normS.join(' '),
    };
  }

  const index = new MiniSearch({
    idField: 'i',
    fields: ['b', 'k', 'e', 's'],
    storeFields: [],
    searchOptions: {
      boost: DEFAULT_BOOST,
      prefix: true,
      fuzzy: 0.2,
    },
  });

  index.addAll(docs);

  entryMap = nextEntryMap;
  normalizedMap = nextNormalizedMap;
  normalizedIndex = nextNormalized;
  miniSearch = index;
}

/**
 * Loads dictionary from IndexedDB or fetches /dict.v5.min.json and caches it.
 */
async function initDictionary() {
  if (isReady || isInitializing) return;
  isInitializing = true;

  try {
    let entries = null;
    /** @type {'cache' | 'network'} */
    let source = 'network';

    emit({ type: 'status', status: 'loading-cache' });
    try {
      const cached = await get(CACHE_KEY);
      if (Array.isArray(cached) && cached.length > 0) {
        entries = cached;
        source = 'cache';
      }
    } catch {
      // IndexedDB may be unavailable in restricted contexts; fall back to network.
    }

    if (!entries) {
      emit({ type: 'status', status: 'downloading' });
      const response = await fetch(DICT_URL, { cache: 'default' });
      if (!response.ok) {
        throw new Error(`Failed to fetch dictionary (HTTP ${response.status}).`);
      }
      const parsed = await response.json();
      entries = validateEntries(parsed);
      source = 'network';

      try {
        await set(CACHE_KEY, entries);
        await Promise.all(LEGACY_CACHE_KEYS.map((key) => del(key)));
      } catch {
        // Ignore storage quota or private-mode IndexedDB errors.
      }
    }

    emit({ type: 'status', status: 'indexing' });
    buildIndex(entries);

    isReady = true;
    emit({ type: 'ready', count: entries.length, source });

    if (pendingSearch) {
      const next = pendingSearch;
      pendingSearch = null;
      executeSearch(next.query, next.mode, next.queryId);
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to load dictionary data.';
    emit({ type: 'error', message });
  } finally {
    isInitializing = false;
  }
}

/**
 * Collects exact matches prioritized by field order and shorter headword length.
 * @param {string} normQuery
 * @param {string[]} exactOrder
 * @returns {Array<{ i: number, rank: number, bLen: number }>}
 */
function findExactMatches(normQuery, exactOrder) {
  /** @type {Array<{ i: number, rank: number, bLen: number }>} */
  const matches = [];

  for (let idx = 0; idx < normalizedIndex.length; idx++) {
    const item = normalizedIndex[idx];
    let bestRank = -1;

    for (let r = 0; r < exactOrder.length; r++) {
      const field = exactOrder[r];
      if (field === 'b') {
        if (item.b.includes(normQuery)) {
          bestRank = r;
          break;
        }
      } else if (field === 'k') {
        if (item.k.includes(normQuery)) {
          bestRank = r;
          break;
        }
      } else if (field === 'e') {
        if (item.e.includes(normQuery)) {
          bestRank = r;
          break;
        }
      } else if (field === 's') {
        if (item.s.includes(normQuery)) {
          bestRank = r;
          break;
        }
      }
    }

    if (bestRank !== -1) {
      matches.push({
        i: item.i,
        rank: bestRank,
        bLen: item.bLen,
        hasPos: item.hasPos,
        eTotalLen: item.eTotalLen,
      });
    }
  }

  matches.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (a.bLen !== b.bLen) return a.bLen - b.bLen;
    if (a.hasPos !== b.hasPos) return b.hasPos - a.hasPos;
    if (a.eTotalLen !== b.eTotalLen) return b.eTotalLen - a.eTotalLen;
    return a.i - b.i;
  });

  return matches;
}

/**
 * Executes a normalized search prioritizing exact matches then MiniSearch ranking.
 * @param {string} rawQuery
 * @param {'english' | 'beary' | 'kannada'} mode
 * @param {number} queryId
 */
function executeSearch(rawQuery, mode, queryId) {
  const trimmed = rawQuery.trim();
  const normQuery = normalizeText(trimmed);

  if (!normQuery) {
    emit({
      type: 'results',
      queryId,
      query: rawQuery,
      mode,
      detectedScript: null,
      results: [],
      total: 0,
      durationMs: 0,
    });
    return;
  }

  if (!miniSearch || !isReady) {
    pendingSearch = { query: rawQuery, mode, queryId };
    return;
  }

  const start = performance.now();
  const script = detectScript(normQuery);
  const { fields, boost, exactOrder } = getSearchConfig(mode);

  const exactMatches = findExactMatches(normQuery, exactOrder);

  const baseOptions = {
    fields,
    boost,
    prefix: true,
    fuzzy: 0.2,
  };

  let ranked = miniSearch.search(normQuery, {
    ...baseOptions,
    combineWith: 'AND',
  });

  if (ranked.length === 0 && normQuery.includes(' ')) {
    ranked = miniSearch.search(normQuery, {
      ...baseOptions,
      combineWith: 'OR',
    });
  }

  const seen = new Set();
  const orderedIds = [];

  for (let i = 0; i < exactMatches.length; i++) {
    const id = exactMatches[i].i;
    if (seen.has(id)) continue;
    seen.add(id);
    orderedIds.push(id);
  }

  for (let i = 0; i < ranked.length; i++) {
    const id = ranked[i].id;
    if (seen.has(id)) continue;
    seen.add(id);
    orderedIds.push(id);
  }

  const shouldCollapse = mode === 'english' || mode === 'kannada';
  const topEntries = [];
  let total = 0;

  if (!shouldCollapse) {
    for (let i = 0; i < orderedIds.length; i++) {
      const entry = entryMap.get(orderedIds[i]);
      if (!entry) continue;
      total++;
      if (topEntries.length < MAX_RESULTS) {
        topEntries.push(entry);
      }
    }
  } else {
    /** @type {Map<string, Array<{ norm: any, entry: any, topIndex: number }>>} */
    const bucketsByK = new Map();
    /** @type {Map<string, Array<{ norm: any, entry: any, topIndex: number }>>} */
    const bucketsByE = new Map();

    const findCollapseTarget = (norm) => {
      if (norm.kKey) {
        const kBucket = bucketsByK.get(norm.kKey);
        if (kBucket) {
          for (let b = 0; b < kBucket.length; b++) {
            if (shouldCollapseVariants(kBucket[b].norm, norm)) {
              return kBucket[b];
            }
          }
        }
      }
      if (norm.eKey) {
        const eBucket = bucketsByE.get(norm.eKey);
        if (eBucket) {
          for (let b = 0; b < eBucket.length; b++) {
            if (shouldCollapseVariants(eBucket[b].norm, norm)) {
              return eBucket[b];
            }
          }
        }
      }
      return null;
    };

    for (let i = 0; i < orderedIds.length; i++) {
      const id = orderedIds[i];
      const entry = entryMap.get(id);
      const norm = normalizedMap.get(id);
      if (!entry || !norm) continue;

      const collapsedInto = findCollapseTarget(norm);
      if (collapsedInto) {
        if (collapsedInto.topIndex !== -1) {
          const merged = mergeCollapsedEntry(
            collapsedInto.entry,
            collapsedInto.norm.b,
            entry,
          );
          collapsedInto.entry = merged;
          topEntries[collapsedInto.topIndex] = merged;
        }
        continue;
      }

      total++;
      const topIndex = topEntries.length < MAX_RESULTS ? topEntries.length : -1;
      if (topIndex !== -1) {
        topEntries.push(entry);
      }

      const record = { norm, entry, topIndex };
      if (norm.kKey) {
        let kBucket = bucketsByK.get(norm.kKey);
        if (!kBucket) {
          kBucket = [];
          bucketsByK.set(norm.kKey, kBucket);
        }
        kBucket.push(record);
      }
      if (norm.eKey) {
        let eBucket = bucketsByE.get(norm.eKey);
        if (!eBucket) {
          eBucket = [];
          bucketsByE.set(norm.eKey, eBucket);
        }
        eBucket.push(record);
      }
    }
  }

  const durationMs = Math.max(0, performance.now() - start);

  emit({
    type: 'results',
    queryId,
    query: rawQuery,
    mode,
    detectedScript: script,
    results: topEntries,
    total,
    durationMs,
  });
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'init') {
    void initDictionary();
  } else if (data.type === 'search') {
    executeSearch(data.query ?? '', data.mode ?? 'english', data.queryId ?? 0);
  }
});
