import MiniSearch from 'minisearch';
import { get, set } from 'idb-keyval';

const CACHE_KEY = 'beary_dict_v1';
const DICT_URL = '/dict.min.json';
const MAX_RESULTS = 30;

const NORMALIZE_RE = /[\u200D\u200C()]/g;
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
/** @type {Array<{ i: number, b: string, bLen: number, k: string[], e: string[], s: string[] }>} */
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

/**
 * Builds the MiniSearch index and fast exact-match lookup array.
 * @param {Array<any>} entries
 */
function buildIndex(entries) {
  const nextEntryMap = new Map();
  const nextNormalized = new Array(entries.length);
  const docs = new Array(entries.length);

  for (let idx = 0; idx < entries.length; idx++) {
    const entry = entries[idx];
    const normB = typeof entry.b === 'string' ? normalizeText(entry.b) : '';
    const normK = Array.isArray(entry.k) ? entry.k.map(normalizeText).filter(Boolean) : [];
    const normE = Array.isArray(entry.e) ? entry.e.map(normalizeText).filter(Boolean) : [];
    const normS = Array.isArray(entry.s) ? entry.s.map(normalizeText).filter(Boolean) : [];

    nextEntryMap.set(entry.i, entry);
    nextNormalized[idx] = {
      i: entry.i,
      b: normB,
      bLen: normB.length,
      k: normK,
      e: normE,
      s: normS,
    };
    docs[idx] = {
      i: entry.i,
      b: normB,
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
  normalizedIndex = nextNormalized;
  miniSearch = index;
}

/**
 * Loads dictionary from IndexedDB or fetches /dict.min.json and caches it.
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
        if (item.b === normQuery) {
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
      matches.push({ i: item.i, rank: bestRank, bLen: item.bLen });
    }
  }

  matches.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (a.bLen !== b.bLen) return a.bLen - b.bLen;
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
  const topEntries = [];
  let total = 0;

  for (let i = 0; i < exactMatches.length; i++) {
    const id = exactMatches[i].i;
    if (seen.has(id)) continue;
    seen.add(id);
    total++;
    if (topEntries.length < MAX_RESULTS) {
      const entry = entryMap.get(id);
      if (entry) topEntries.push(entry);
    }
  }

  for (let i = 0; i < ranked.length; i++) {
    const id = ranked[i].id;
    if (seen.has(id)) continue;
    seen.add(id);
    total++;
    if (topEntries.length < MAX_RESULTS) {
      const entry = entryMap.get(id);
      if (entry) topEntries.push(entry);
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
