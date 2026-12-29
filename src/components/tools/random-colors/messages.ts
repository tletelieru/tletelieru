import { defineMessages } from '~/i18n/react';

export const randomColorsMessages = defineMessages({
  en: {
    format: 'Format',
    count: 'How many',
    generate: 'Generate again',
    colors: 'Colors',
    copy: (text: string) => `Copy ${text}`,
    lock: (text: string) => `Lock ${text}`,
    palette: 'Palette',
    paletteFor: (text: string) => `Palette for ${text}`,
  },
  es: {
    format: 'Formato',
    count: 'Cantidad',
    generate: 'Generar de nuevo',
    colors: 'Colores',
    copy: (text: string) => `Copiar ${text}`,
    lock: (text: string) => `Bloquear ${text}`,
    palette: 'Paleta',
    paletteFor: (text: string) => `Paleta para ${text}`,
  },
});
