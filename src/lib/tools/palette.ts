import {
  amber,
  blue,
  blueGrey,
  brown,
  cyan,
  deepOrange,
  deepPurple,
  green,
  grey,
  indigo,
  lightBlue,
  lightGreen,
  lime,
  orange,
  pink,
  purple,
  red,
  teal,
  yellow,
} from '@mui/material/colors';
import { hslToRgb, parseColor, rgbToHsl, toHex, toRgbString, type Rgba } from './color';

export const tones = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
export type Tone = (typeof tones)[number];

export const paletteIds = [
  'primary',
  'complementary',
  'analogous1',
  'analogous2',
  'triadic1',
  'triadic2',
] as const;
export type PaletteId = (typeof paletteIds)[number];

export const paletteGroups = [
  { id: 'primary', rows: ['primary'] },
  { id: 'complementary', rows: ['complementary'] },
  { id: 'analogous', rows: ['analogous1', 'analogous2'] },
  { id: 'triadic', rows: ['triadic1', 'triadic2'] },
] as const satisfies readonly { id: string; rows: readonly PaletteId[] }[];

export type ColorFormat = 'hex' | 'rgb';
export const exportFormats = ['css', 'json', 'mui'] as const;
export type ExportFormat = (typeof exportFormats)[number];

export interface ToneColor {
  tone: Tone;
  color: Rgba;
}

export interface TonalPalette {
  id: PaletteId;
  base: Tone;
  colors: ToneColor[];
}

const HUE_SHIFT: Record<PaletteId, number> = {
  primary: 0,
  complementary: 180,
  analogous1: -30,
  analogous2: 30,
  triadic1: 60,
  triadic2: 120,
};

interface Lab {
  l: number;
  a: number;
  b: number;
}

interface Lch {
  l: number;
  c: number;
  h: number;
}

const WHITE = { x: 0.95047, y: 1, z: 1.08883 };
const LIGHTNESS_TOLERANCE = [
  2.048875457, 5.124792061, 8.751659557, 12.07628774, 13.91449542, 15.92738893, 15.46585818,
  15.09779227, 15.13738673, 15.09818372,
];
const CHROMA_TOLERANCE = [
  1.762442714, 4.213532634, 7.395827458, 11.07174158, 13.89634504, 16.37591477, 16.27071136,
  16.54160806, 17.35916727, 19.88410864,
];
const LOW_CHROMA = 30;
const MIN_LIGHTNESS_STEP = 1.7;

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const degrees = (angle: number) => ((angle * 180) / Math.PI + 360) % 360;

function rgbToLab({ r, g, b }: Rgba): Lab {
  const linear = (channel: number) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const f = (value: number) =>
    value > 216 / 24389 ? Math.cbrt(value) : ((24389 / 27) * value + 16) / 116;
  const [red, green, blueChannel] = [linear(r), linear(g), linear(b)];
  const x = f((0.4124564 * red + 0.3575761 * green + 0.1804375 * blueChannel) / WHITE.x);
  const y = f((0.2126729 * red + 0.7151522 * green + 0.072175 * blueChannel) / WHITE.y);
  const z = f((0.0193339 * red + 0.119192 * green + 0.9503041 * blueChannel) / WHITE.z);
  return { l: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) };
}

function labToRgb({ l, a, b }: Lab): Rgba {
  const inverse = (value: number) =>
    value ** 3 > 216 / 24389 ? value ** 3 : (116 * value - 16) / (24389 / 27);
  const fy = (l + 16) / 116;
  const x = inverse(fy + a / 500) * WHITE.x;
  const y = inverse(fy) * WHITE.y;
  const z = inverse(fy - b / 200) * WHITE.z;
  const encode = (value: number) => {
    const encoded = value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
    return Math.min(255, Math.max(0, Math.round(encoded * 255)));
  };
  return {
    r: encode(3.2404542 * x - 1.5371385 * y - 0.4985314 * z),
    g: encode(-0.969266 * x + 1.8760108 * y + 0.041556 * z),
    b: encode(0.0556434 * x - 0.2040259 * y + 1.0572252 * z),
    a: 1,
  };
}

const labToLch = ({ l, a, b }: Lab): Lch => ({
  l,
  c: Math.hypot(a, b),
  h: degrees(Math.atan2(b, a)),
});

const lchToLab = ({ l, c, h }: Lch): Lab => ({
  l,
  a: c * Math.cos(radians(h)),
  b: c * Math.sin(radians(h)),
});

function hueMean(first: number, second: number, chroma: number): number {
  if (chroma === 0) return first + second;
  if (Math.abs(first - second) <= 180) return (first + second) / 2;
  return first + second < 360 ? (first + second + 360) / 2 : (first + second - 360) / 2;
}

function hueDelta(first: number, second: number, chroma: number): number {
  if (chroma === 0) return 0;
  const delta = second - first;
  if (Math.abs(delta) <= 180) return delta;
  return delta > 0 ? delta - 360 : delta + 360;
}

function colorDistance(first: Lab, second: Lab): number {
  const meanL = (first.l + second.l) / 2;
  const meanC = (Math.hypot(first.a, first.b) + Math.hypot(second.a, second.b)) / 2;
  const g = 0.5 * (1 - Math.sqrt(meanC ** 7 / (meanC ** 7 + 25 ** 7)));
  const a1 = first.a * (1 + g);
  const a2 = second.a * (1 + g);
  const c1 = Math.hypot(a1, first.b);
  const c2 = Math.hypot(a2, second.b);
  const h1 = degrees(Math.atan2(first.b, a1));
  const h2 = degrees(Math.atan2(second.b, a2));
  const c = (c1 + c2) / 2;
  const h = hueMean(h1, h2, c1 * c2);
  const deltaH = 2 * Math.sqrt(c1 * c2) * Math.sin(radians(hueDelta(h1, h2, c1 * c2)) / 2);
  const t =
    1 -
    0.17 * Math.cos(radians(h - 30)) +
    0.24 * Math.cos(radians(2 * h)) +
    0.32 * Math.cos(radians(3 * h + 6)) -
    0.2 * Math.cos(radians(4 * h - 63));
  const lightness =
    (second.l - first.l) / (1 + (0.015 * (meanL - 50) ** 2) / Math.sqrt(20 + (meanL - 50) ** 2));
  const chroma = (c2 - c1) / (1 + 0.045 * c);
  const hue = deltaH / (1 + 0.015 * c * t);
  const rotation =
    -2 *
    Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7)) *
    Math.sin(radians(60 * Math.exp(-(((h - 275) / 25) ** 2))));
  return Math.sqrt(lightness ** 2 + chroma ** 2 + hue ** 2 + rotation * chroma * hue);
}

function labOf(hex: string): Lab {
  const parsed = parseColor(hex);
  if (!parsed.ok) throw new Error(`Invalid reference color: ${hex}`);
  return rgbToLab(parsed.color);
}

const REFERENCES: Lab[][] = [
  red,
  pink,
  purple,
  deepPurple,
  indigo,
  blue,
  lightBlue,
  cyan,
  teal,
  green,
  lightGreen,
  lime,
  yellow,
  amber,
  orange,
  deepOrange,
  brown,
  grey,
  blueGrey,
].map((hue) => tones.map((tone) => labOf(hue[tone])));

function closestReference(color: Lab): { reference: Lab[]; index: number } {
  let best = { reference: REFERENCES[0] as Lab[], index: 0 };
  let shortest = Infinity;
  for (const reference of REFERENCES) {
    for (const [index, candidate] of reference.entries()) {
      const distance = colorDistance(candidate, color);
      if (distance < shortest) {
        shortest = distance;
        best = { reference, index };
      }
    }
  }
  return best;
}

export function tonalScale(color: Rgba): { base: Tone; colors: ToneColor[] } {
  const opaque = {
    r: Math.round(color.r),
    g: Math.round(color.g),
    b: Math.round(color.b),
    a: 1,
  };
  const lab = rgbToLab(color);
  const { reference, index: baseIndex } = closestReference(lab);
  const source = labToLch(lab);
  const anchor = labToLch(reference[baseIndex] as Lab);
  const lowChroma = labToLch(reference[5] as Lab).c < LOW_CHROMA;
  const delta = { l: anchor.l - source.l, c: anchor.c - source.c, h: anchor.h - source.h };
  const ratio = (scale: number[], index: number) =>
    (scale[index] as number) / (scale[baseIndex] as number);
  let ceiling = 100;

  const colors = tones.map((tone, index): ToneColor => {
    if (index === baseIndex) {
      ceiling = Math.max(source.l - MIN_LIGHTNESS_STEP, 0);
      return { tone, color: opaque };
    }
    const current = labToLch(reference[index] as Lab);
    const l = Math.max(
      0,
      Math.min(current.l - ratio(LIGHTNESS_TOLERANCE, index) * delta.l, ceiling),
    );
    const chromaShift = lowChroma
      ? delta.c
      : delta.c * Math.min(ratio(CHROMA_TOLERANCE, index), 1.25);
    ceiling = Math.max(l - MIN_LIGHTNESS_STEP, 0);
    return {
      tone,
      color: labToRgb(
        lchToLab({
          l,
          c: Math.max(0, current.c - chromaShift),
          h: (current.h - delta.h + 360) % 360,
        }),
      ),
    };
  });
  return { base: tones[baseIndex] as Tone, colors };
}

function rotateHue(color: Rgba, shift: number): Rgba {
  if (shift === 0) return { ...color, a: 1 };
  const hsl = rgbToHsl(color);
  const { r, g, b } = hslToRgb({ ...hsl, h: Math.round(hsl.h) + shift });
  return { r, g, b, a: 1 };
}

export function buildPalettes(color: Rgba): TonalPalette[] {
  return paletteIds.map((id) => ({ id, ...tonalScale(rotateHue(color, HUE_SHIFT[id])) }));
}

export function formatColor(color: Rgba, format: ColorFormat): string {
  return format === 'rgb' ? toRgbString(color) : toHex(color);
}

const toneOf = (palette: TonalPalette, tone: Tone): string =>
  toHex((palette.colors.find((entry) => entry.tone === tone) as ToneColor).color);

function shiftTone(base: Tone, steps: number): Tone {
  const index = tones.indexOf(base) + steps;
  return tones[Math.min(tones.length - 1, Math.max(0, index))] as Tone;
}

function toMui(palettes: TonalPalette[]): string {
  const rows = palettes.map((palette) => {
    const shades = palette.colors.map(({ tone, color }) => `    ${tone}: '${toHex(color)}',`);
    return [
      `  ${palette.id}: {`,
      `    light: '${toneOf(palette, shiftTone(palette.base, -2))}',`,
      `    main: '${toneOf(palette, palette.base)}',`,
      `    dark: '${toneOf(palette, shiftTone(palette.base, 2))}',`,
      ...shades,
      '  },',
    ].join('\n');
  });
  return ['export const palette = {', ...rows, '};'].join('\n');
}

export function exportPalettes(
  palettes: TonalPalette[],
  format: ExportFormat,
  colorFormat: ColorFormat,
): string {
  if (format === 'mui') return toMui(palettes);
  if (format === 'json') {
    const entries = palettes.map(({ id, colors }) => [
      id,
      Object.fromEntries(colors.map(({ tone, color }) => [tone, formatColor(color, colorFormat)])),
    ]);
    return JSON.stringify(Object.fromEntries(entries), null, 2);
  }
  const lines = palettes.flatMap(({ id, colors }) =>
    colors.map(({ tone, color }) => `  --${id}-${tone}: ${formatColor(color, colorFormat)};`),
  );
  return [':root {', ...lines, '}'].join('\n');
}
