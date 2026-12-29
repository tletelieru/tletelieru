export interface Lap {
  split: number;
  total: number;
}

export interface Stopwatch {
  startedAt: number | null;
  accumulated: number;
  laps: Lap[];
}

export const idleStopwatch: Stopwatch = { startedAt: null, accumulated: 0, laps: [] };

export function elapsedAt({ startedAt, accumulated }: Stopwatch, now: number): number {
  return startedAt === null ? accumulated : accumulated + Math.max(0, now - startedAt);
}

export function startStopwatch(state: Stopwatch, now: number): Stopwatch {
  return state.startedAt === null ? { ...state, startedAt: now } : state;
}

export function pauseStopwatch(state: Stopwatch, now: number): Stopwatch {
  return { ...state, startedAt: null, accumulated: elapsedAt(state, now) };
}

export function addLap(state: Stopwatch, now: number): Stopwatch {
  if (state.startedAt === null) return state;
  const total = elapsedAt(state, now);
  const previous = state.laps.at(-1)?.total ?? 0;
  return { ...state, laps: [...state.laps, { split: total - previous, total }] };
}

const pad = (value: number) => String(value).padStart(2, '0');

export function formatElapsed(ms: number): string {
  const centiseconds = Math.floor(ms / 10);
  const seconds = Math.floor(centiseconds / 100);
  const hours = Math.floor(seconds / 3600);
  const clock = `${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}.${pad(centiseconds % 100)}`;
  return `${pad(hours)}:${clock}`;
}

export function formatLaps(laps: readonly Lap[]): string {
  return laps
    .map(({ split, total }, index) =>
      [String(index + 1), formatElapsed(split), formatElapsed(total)].join('\t'),
    )
    .join('\n');
}
