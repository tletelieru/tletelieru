export const MAX_SECONDS = 99 * 3600 + 59 * 60 + 59;
export const timerPresets = [1, 5, 10, 25] as const;

export type TimerState =
  | { status: 'idle' }
  | { status: 'running'; endsAt: number }
  | { status: 'paused'; remaining: number }
  | { status: 'done' };

export interface DurationParts {
  hours: number;
  minutes: number;
  seconds: number;
}

const limit = (value: number, max: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(0, Math.trunc(value))) : 0;

export const clampSeconds = (value: number) => limit(value, MAX_SECONDS);

export function splitDuration(total: number): DurationParts {
  const value = clampSeconds(total);
  return {
    hours: Math.floor(value / 3600),
    minutes: Math.floor(value / 60) % 60,
    seconds: value % 60,
  };
}

export function joinDuration({ hours, minutes, seconds }: DurationParts): number {
  return limit(hours, 99) * 3600 + limit(minutes, 59) * 60 + limit(seconds, 59);
}

export function remainingAt(state: TimerState, durationMs: number, now: number): number {
  if (state.status === 'idle') return durationMs;
  if (state.status === 'done') return 0;
  return state.status === 'paused' ? state.remaining : Math.max(0, state.endsAt - now);
}

export function extendTimer(state: TimerState, ms: number): TimerState {
  if (state.status === 'running') return { ...state, endsAt: state.endsAt + ms };
  if (state.status === 'paused') return { ...state, remaining: state.remaining + ms };
  return state;
}

export function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}
