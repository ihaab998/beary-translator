import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  DetectedScript,
  DictEntry,
  DictSource,
  DictStatus,
  SearchMode,
  WorkerRequest,
  WorkerResponse,
} from '../types/dictionary';

interface DictionarySearchState {
  status: DictStatus;
  errorMessage: string | null;
  wordCount: number;
  source: DictSource;
  results: DictEntry[];
  total: number;
  detectedScript: DetectedScript;
  durationMs: number;
  isSearching: boolean;
  settledQuery: string;
  settledMode: SearchMode;
  retry: () => void;
}

export function useDictionarySearch(
  query: string,
  mode: SearchMode,
): DictionarySearchState {
  const [status, setStatus] = useState<DictStatus>('loading-cache');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [wordCount, setWordCount] = useState<number>(0);
  const [source, setSource] = useState<DictSource>(null);
  const [results, setResults] = useState<DictEntry[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [detectedScript, setDetectedScript] = useState<DetectedScript>(null);
  const [durationMs, setDurationMs] = useState<number>(0);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [settledQuery, setSettledQuery] = useState<string>('');
  const [settledMode, setSettledMode] = useState<SearchMode>(mode);
  const [workerEpoch, setWorkerEpoch] = useState<number>(0);

  const workerRef = useRef<Worker | null>(null);
  const queryIdRef = useRef<number>(0);
  const latestInputRef = useRef<{ query: string; mode: SearchMode }>({
    query,
    mode,
  });
  latestInputRef.current = { query, mode };

  useEffect(() => {
    const worker = new Worker(
      new URL('../workers/searchWorker.js', import.meta.url),
      { type: 'module' },
    );
    workerRef.current = worker;

    const handleMessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'status') {
        setStatus(msg.status);
        return;
      }

      if (msg.type === 'ready') {
        setWordCount(msg.count);
        setSource(msg.source);
        setErrorMessage(null);
        setStatus('ready');
        return;
      }

      if (msg.type === 'error') {
        setErrorMessage(msg.message);
        setIsSearching(false);
        setStatus('error');
        return;
      }

      if (msg.type === 'results') {
        if (msg.queryId !== queryIdRef.current) return;
        setResults(msg.results);
        setTotal(msg.total);
        setDetectedScript(msg.detectedScript);
        setDurationMs(msg.durationMs);
        setSettledQuery(msg.query);
        setSettledMode(msg.mode);
        setIsSearching(false);
      }
    };

    const handleError = () => {
      setErrorMessage('Search engine encountered an unexpected error.');
      setIsSearching(false);
      setStatus('error');
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);

    const initMsg: WorkerRequest = { type: 'init' };
    worker.postMessage(initMsg);

    const current = latestInputRef.current;
    if (current.query.trim()) {
      const nextId = ++queryIdRef.current;
      const searchMsg: WorkerRequest = {
        type: 'search',
        query: current.query,
        mode: current.mode,
        queryId: nextId,
      };
      worker.postMessage(searchMsg);
    }

    return () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      worker.terminate();
      workerRef.current = null;
    };
  }, [workerEpoch]);

  useEffect(() => {
    const trimmed = query.trim();
    const nextId = ++queryIdRef.current;

    if (!trimmed) {
      setResults([]);
      setTotal(0);
      setDetectedScript(null);
      setDurationMs(0);
      setSettledQuery('');
      setSettledMode(mode);
      setIsSearching(false);
      return;
    }

    const worker = workerRef.current;
    if (!worker) return;

    setIsSearching(true);
    const searchMsg: WorkerRequest = {
      type: 'search',
      query,
      mode,
      queryId: nextId,
    };
    worker.postMessage(searchMsg);
  }, [query, mode]);

  const retry = useCallback(() => {
    setStatus('loading-cache');
    setErrorMessage(null);
    setWorkerEpoch((n) => n + 1);
  }, []);

  return {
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
    settledMode,
    retry,
  };
}
