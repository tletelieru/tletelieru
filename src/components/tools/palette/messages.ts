import { defineMessages } from '~/i18n/react';
import type { ColorError } from '~/lib/tools/color';
import type { PaletteId } from '~/lib/tools/palette';

export const paletteMessages = defineMessages({
  en: {
    color: 'Primary color',
    picker: 'Pick a color',
    useTone: (tone: number) => `Use tone ${tone} as the primary color`,
    intensity: 'Saturation and brightness',
    intensityValue: (s: number, v: number) => `Saturation ${s}%, brightness ${v}%`,
    hue: 'Hue',
    random: 'Random',
    format: 'Format',
    groups: {
      primary: 'Primary',
      complementary: 'Complementary',
      analogous: 'Analogous',
      triadic: 'Triadic',
    },
    rows: {
      primary: 'Primary',
      complementary: 'Complementary',
      analogous1: 'Analogous 1',
      analogous2: 'Analogous 2',
      triadic1: 'Triadic 1',
      triadic2: 'Triadic 2',
    } satisfies Record<PaletteId, string>,
    tile: (row: string, tone: number, text: string, base: boolean) =>
      `${row} ${tone}: copy ${text}${base ? ' (base)' : ''}`,
    scope: 'Export',
    all: 'All palettes',
    exportAs: 'Export as',
    exports: { css: 'CSS', json: 'JSON', mui: 'MUI' },
    exported: 'Export',
    error: (error: ColorError): string =>
      error.code === 'empty' ? 'Enter a color.' : `"${error.input}" is not a color.`,
  },
  es: {
    color: 'Color primario',
    picker: 'Elegir un color',
    useTone: (tone: number) => `Usar el tono ${tone} como color primario`,
    intensity: 'Saturación y brillo',
    intensityValue: (s: number, v: number) => `Saturación ${s} %, brillo ${v} %`,
    hue: 'Tono',
    random: 'Al azar',
    format: 'Formato',
    groups: {
      primary: 'Primaria',
      complementary: 'Complementaria',
      analogous: 'Análoga',
      triadic: 'Triádica',
    },
    rows: {
      primary: 'Primaria',
      complementary: 'Complementaria',
      analogous1: 'Análoga 1',
      analogous2: 'Análoga 2',
      triadic1: 'Triádica 1',
      triadic2: 'Triádica 2',
    } satisfies Record<PaletteId, string>,
    tile: (row: string, tone: number, text: string, base: boolean) =>
      `${row} ${tone}: copiar ${text}${base ? ' (base)' : ''}`,
    scope: 'Exportar',
    all: 'Todas las paletas',
    exportAs: 'Exportar como',
    exports: { css: 'CSS', json: 'JSON', mui: 'MUI' },
    exported: 'Exportación',
    error: (error: ColorError): string =>
      error.code === 'empty' ? 'Escribe un color.' : `"${error.input}" no es un color.`,
  },
});
