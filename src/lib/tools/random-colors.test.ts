import { describe, expect, it } from 'vitest';
import { cryptoBytes, MAX_COLORS, randomColor, rerollColors, resizeColors } from './random-colors';

const white = { r: 255, g: 255, b: 255, a: 1 };
const black = { r: 0, g: 0, b: 0, a: 1 };

describe('random colors', () => {
  it('builds an opaque color from random bytes', () => {
    expect(randomColor((bytes) => bytes.fill(255))).toEqual(white);
    const { r, g, b } = randomColor(cryptoBytes);
    for (const channel of [r, g, b]) expect(channel).toBeLessThanOrEqual(255);
  });

  it('keeps existing colors when the count changes', () => {
    const zeros = (bytes: Uint8Array<ArrayBuffer>) => bytes.fill(0);
    expect(resizeColors([white], 3, zeros)).toEqual([white, black, black]);
    expect(resizeColors([white, black], 1, zeros)).toEqual([white]);
    expect(resizeColors([], 999, zeros)).toHaveLength(MAX_COLORS);
  });

  it('rerolls only unlocked colors', () => {
    expect(rerollColors([white, white], new Set([0]), (bytes) => bytes.fill(0))).toEqual([
      white,
      black,
    ]);
  });
});
