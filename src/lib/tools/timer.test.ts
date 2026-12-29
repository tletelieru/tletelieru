import { describe, expect, it } from 'vitest';
import {
  extendTimer,
  formatCountdown,
  joinDuration,
  MAX_SECONDS,
  remainingAt,
  splitDuration,
} from './timer';

describe('timer', () => {
  it('splits and joins durations', () => {
    expect(splitDuration(3723)).toEqual({ hours: 1, minutes: 2, seconds: 3 });
    expect(joinDuration({ hours: 1, minutes: 2, seconds: 3 })).toBe(3723);
    expect(joinDuration({ hours: 500, minutes: 80, seconds: -4 })).toBe(99 * 3600 + 59 * 60);
    expect(joinDuration(splitDuration(9e9))).toBe(MAX_SECONDS);
  });

  it('derives the remaining time from the end mark', () => {
    expect(remainingAt({ status: 'idle' }, 5000, 0)).toBe(5000);
    expect(remainingAt({ status: 'running', endsAt: 9000 }, 5000, 6000)).toBe(3000);
    expect(remainingAt({ status: 'running', endsAt: 9000 }, 5000, 60_000)).toBe(0);
    expect(remainingAt({ status: 'paused', remaining: 1200 }, 5000, 60_000)).toBe(1200);
    expect(remainingAt({ status: 'done' }, 5000, 0)).toBe(0);
  });

  it('extends only an active timer', () => {
    expect(extendTimer({ status: 'running', endsAt: 10 }, 5)).toEqual({
      status: 'running',
      endsAt: 15,
    });
    expect(extendTimer({ status: 'paused', remaining: 10 }, 5)).toEqual({
      status: 'paused',
      remaining: 15,
    });
    expect(extendTimer({ status: 'done' }, 5)).toEqual({ status: 'done' });
  });

  it('rounds up so it only shows zero at the end', () => {
    expect(formatCountdown(1)).toBe('00:00:01');
    expect(formatCountdown(0)).toBe('00:00:00');
    expect(formatCountdown(3_723_000)).toBe('01:02:03');
  });
});
