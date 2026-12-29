import { useCallback, useState, type KeyboardEvent, type PointerEvent } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import { useMessages } from '~/i18n/react';
import { hsvToRgb, rgbToHsv, toHex, type Hsv, type Rgba } from '~/lib/tools/color';
import type { TonalPalette } from '~/lib/tools/palette';
import { paletteMessages } from './messages';

const RAINBOW = 'linear-gradient(90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)';
const PANEL_HEIGHT = 120;
const STEPS: Record<string, { s: number; v: number }> = {
  ArrowLeft: { s: -1, v: 0 },
  ArrowRight: { s: 1, v: 0 },
  ArrowUp: { s: 0, v: 1 },
  ArrowDown: { s: 0, v: -1 },
};
const ring = {
  border: '2px solid #fff',
  borderRadius: '50%',
  boxShadow: '0 0 2px 1px rgb(0 0 0 / 0.45)',
};

const percent = (value: number) => Math.min(100, Math.max(0, value));

interface ColorPickerProps {
  color: Rgba;
  palette: TonalPalette;
  onChange: (hex: string) => void;
}

export function ColorPicker({ color, palette, onChange }: ColorPickerProps) {
  const t = useMessages(paletteMessages);
  const hex = toHex({ ...color, a: 1 });
  const [picked, setPicked] = useState<{ hex: string; hsv: Hsv } | null>(null);
  const hsv = picked?.hex === hex ? picked.hsv : rgbToHsv(color);

  const pick = useCallback(
    (next: Hsv) => {
      const nextHex = toHex(hsvToRgb(next));
      setPicked({ hex: nextHex, hsv: next });
      onChange(nextHex);
    },
    [onChange],
  );

  const pickAt = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    pick({
      h: hsv.h,
      s: percent(((event.clientX - box.left) / box.width) * 100),
      v: percent(100 - ((event.clientY - box.top) / box.height) * 100),
    });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const size = event.shiftKey ? 10 : 1;
    pick({ h: hsv.h, s: percent(hsv.s + step.s * size), v: percent(hsv.v + step.v * size) });
  };

  return (
    <Stack spacing={1.5} role="group" aria-label={t.picker} sx={{ flex: '0 1 280px' }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)' }}>
        {[...palette.colors].reverse().map((entry) => {
          const base = entry.tone === palette.base;
          return (
            <ButtonBase
              key={entry.tone}
              aria-label={t.useTone(entry.tone)}
              aria-pressed={base}
              onClick={() => onChange(toHex(entry.color))}
              sx={{
                height: 28,
                bgcolor: toHex(entry.color),
                '&:focus-visible': { outline: '2px solid', outlineOffset: 2, zIndex: 1 },
              }}
            >
              {base && <Box component="span" sx={{ ...ring, width: 12, height: 12 }} />}
            </ButtonBase>
          );
        })}
      </Box>
      <Box
        role="slider"
        tabIndex={0}
        aria-label={t.intensity}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s)}
        aria-valuetext={t.intensityValue(Math.round(hsv.s), Math.round(hsv.v))}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture?.(event.pointerId);
          pickAt(event);
        }}
        onPointerMove={(event) => {
          if (event.buttons === 1) pickAt(event);
        }}
        sx={{
          position: 'relative',
          height: PANEL_HEIGHT,
          borderRadius: 1,
          cursor: 'crosshair',
          touchAction: 'none',
          userSelect: 'none',
          background: `linear-gradient(0deg, #000, transparent), linear-gradient(90deg, #fff, hsl(${hsv.h} 100% 50%))`,
          '&:focus-visible': { outline: '2px solid', outlineOffset: 2 },
        }}
      >
        <Box
          style={{ left: `${hsv.s}%`, top: `${100 - hsv.v}%` }}
          sx={{
            ...ring,
            position: 'absolute',
            width: 14,
            height: 14,
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
          }}
        />
      </Box>
      <Slider
        aria-label={t.hue}
        min={0}
        max={360}
        value={Math.round(hsv.h)}
        track={false}
        onChange={(_, value) => pick({ ...hsv, h: value as number })}
        sx={{
          py: 1,
          '& .MuiSlider-rail': { background: RAINBOW, opacity: 1, height: 6 },
          '& .MuiSlider-thumb': {
            ...ring,
            width: 18,
            height: 18,
            bgcolor: `hsl(${hsv.h} 100% 50%)`,
          },
        }}
      />
    </Stack>
  );
}
