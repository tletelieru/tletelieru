import { useCallback, useState, useSyncExternalStore } from 'react';

export interface Ticker {
  subscribe: (listener: () => void) => () => void;
  now: () => number;
}

function startInterval(callback: () => void, ms: number): () => void {
  const fallback = () => {
    const id = setInterval(callback, ms);
    return () => clearInterval(id);
  };
  if (typeof Worker === 'undefined' || typeof URL.createObjectURL !== 'function') return fallback();
  try {
    const url = URL.createObjectURL(
      new Blob([`setInterval(() => postMessage(0), ${ms})`], { type: 'text/javascript' }),
    );
    const worker = new Worker(url);
    worker.onmessage = callback;
    return () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };
  } catch {
    return fallback();
  }
}

export function createTicker(ms: number): Ticker {
  const listeners = new Set<() => void>();
  let current = 0;
  let stop: (() => void) | null = null;

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (!stop) {
        current = Date.now();
        stop = startInterval(() => {
          current = Date.now();
          for (const notify of listeners) notify();
        }, ms);
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        stop?.();
        stop = null;
      };
    },
    now: () => current,
  };
}

const idle = () => () => {};
const zero = () => 0;

export function useTicker(active: boolean, ms: number): number {
  const [ticker] = useState(() => createTicker(ms));
  const now = useCallback(() => (active ? ticker.now() : 0), [active, ticker]);
  return useSyncExternalStore(active ? ticker.subscribe : idle, now, zero);
}
