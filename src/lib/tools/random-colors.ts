import { clampInt } from './_shared/lines';
import type { Rgba } from './color';

export const MAX_COLORS = 24;

export type ByteSource = (values: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer>;

export const cryptoBytes: ByteSource = (values) => crypto.getRandomValues(values);

export const clampCount = (count: number) => clampInt(count, 1, MAX_COLORS);

export function randomColor(random: ByteSource): Rgba {
  const [r = 0, g = 0, b = 0] = random(new Uint8Array(3));
  return { r, g, b, a: 1 };
}

export function resizeColors(current: readonly Rgba[], count: number, random: ByteSource): Rgba[] {
  return Array.from(
    { length: clampCount(count) },
    (_, index) => current[index] ?? randomColor(random),
  );
}

export function rerollColors(
  current: readonly Rgba[],
  locked: ReadonlySet<number>,
  random: ByteSource,
): Rgba[] {
  return current.map((color, index) => (locked.has(index) ? color : randomColor(random)));
}
