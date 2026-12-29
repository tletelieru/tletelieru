import { describe, expect, it } from 'vitest';
import {
  addLap,
  elapsedAt,
  formatElapsed,
  formatLaps,
  idleStopwatch,
  pauseStopwatch,
  startStopwatch,
} from './stopwatch';

describe('stopwatch', () => {
  it('measures from clock marks and keeps time across pauses', () => {
    const running = startStopwatch(idleStopwatch, 1000);
    expect(elapsedAt(running, 3500)).toBe(2500);
    const paused = pauseStopwatch(running, 3500);
    expect(elapsedAt(paused, 99_000)).toBe(2500);
    expect(elapsedAt(startStopwatch(paused, 100_000), 100_500)).toBe(3000);
  });

  it('never goes backwards and ignores a second start', () => {
    const running = startStopwatch(idleStopwatch, 1000);
    expect(elapsedAt(running, 500)).toBe(0);
    expect(startStopwatch(running, 5000)).toBe(running);
  });

  it('records laps with split and total', () => {
    const first = addLap(startStopwatch(idleStopwatch, 0), 1500);
    const second = addLap(first, 4000);
    expect(second.laps).toEqual([
      { split: 1500, total: 1500 },
      { split: 2500, total: 4000 },
    ]);
    expect(formatLaps(second.laps)).toBe(
      '1\t00:00:01.50\t00:00:01.50\n2\t00:00:02.50\t00:00:04.00',
    );
    expect(addLap(idleStopwatch, 10)).toBe(idleStopwatch);
  });

  it('formats hours, minutes, seconds and hundredths', () => {
    expect(formatElapsed(0)).toBe('00:00:00.00');
    expect(formatElapsed(3_723_459)).toBe('01:02:03.45');
    expect(formatElapsed(360_000_000)).toBe('100:00:00.00');
  });
});
