import { describe, expect, it } from 'vitest';
import { parseColor, toHex, type Rgba } from './color';
import {
  buildPalettes,
  exportPalettes,
  paletteIds,
  tonalScale,
  tones,
  type PaletteId,
  type TonalPalette,
} from './palette';
import { materialPalettes } from './palette.fixtures';

function color(text: string): Rgba {
  const parsed = parseColor(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.color;
}

function channelGap(first: Rgba, second: Rgba): number {
  return Math.max(
    Math.abs(first.r - second.r),
    Math.abs(first.g - second.g),
    Math.abs(first.b - second.b),
  );
}

describe('buildPalettes', () => {
  const cases = Object.entries(materialPalettes).flatMap(([input, rows]) =>
    rows.map((row, index) => [input, paletteIds[index] as PaletteId, row] as const),
  );

  it.each(cases)('matches the Material 2 tool for #%s %s', (input, id, row) => {
    const palette = buildPalettes(color(input)).find((entry) => entry.id === id) as TonalPalette;
    const actual = [...palette.colors].reverse();
    const expected = row.split(' ');
    expect(actual.findIndex(({ tone }) => tone === palette.base)).toBe(
      expected.findIndex((cell) => cell.startsWith('*')),
    );
    const gaps = expected.map((cell, index) =>
      channelGap(color(cell.replace('*', '')), actual[index]?.color as Rgba),
    );
    expect(Math.max(...gaps)).toBeLessThanOrEqual(2);
  });
});

describe('tonalScale', () => {
  it('keeps the base color and marks its tone', () => {
    const scale = tonalScale(color('#7b4fa6'));
    expect(scale.base).toBe(400);
    expect(toHex(scale.colors[4]?.color as Rgba)).toBe('#7b4fa6');
  });

  it.each(['#000000', '#ffffff', '#808080', '#ff0000', '#00ff00', '#ffff00'])(
    'darkens steadily for %s',
    (hex) => {
      const { colors } = tonalScale(color(hex));
      expect(colors.map((entry) => entry.tone)).toEqual([...tones]);
      const sums = colors.map((entry) => entry.color.r + entry.color.g + entry.color.b);
      for (const sum of sums) expect(Number.isInteger(sum)).toBe(true);
      expect(sums[0]).toBeGreaterThanOrEqual(sums[9] as number);
    },
  );

  it('ignores transparency', () => {
    expect(tonalScale(color('#7b4fa680')).colors[4]?.color.a).toBe(1);
  });
});

describe('exportPalettes', () => {
  const palettes = buildPalettes(color('#7b4fa6'));

  it('exports CSS variables in the chosen notation', () => {
    expect(exportPalettes(palettes, 'css', 'hex')).toContain('  --primary-400: #7b4fa6;');
    expect(exportPalettes(palettes, 'css', 'rgb')).toContain('  --primary-400: rgb(123 79 166);');
  });

  it('exports JSON with every row', () => {
    const parsed = JSON.parse(exportPalettes(palettes, 'json', 'hex'));
    expect(Object.keys(parsed)).toEqual([...paletteIds]);
    expect(parsed.primary['400']).toBe('#7b4fa6');
  });

  it('exports a MUI palette with main, light and dark', () => {
    const text = exportPalettes(palettes.slice(0, 1), 'mui', 'rgb');
    expect(text).toContain("main: '#7b4fa6'");
    expect(text).toContain('light:');
    expect(text).not.toContain('complementary');
  });
});
