import { useCallback, useMemo, useState, type ChangeEvent } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import SvgIcon from '@mui/material/SvgIcon';
import { useLocale, useMessages } from '~/i18n/react';
import { useHydrated } from '~/lib/hydration';
import { toHex, type Rgba } from '~/lib/tools/color';
import { formatColor, type ColorFormat } from '~/lib/tools/palette';
import {
  clampCount,
  cryptoBytes,
  MAX_COLORS,
  rerollColors,
  resizeColors,
} from '~/lib/tools/random-colors';
import { withBase } from '~/lib/tools/registry';
import { useUrlState } from '~/lib/url-state';
import { ColorFormatToggle } from '../_shared/ColorFormatToggle';
import { ColorTile } from '../_shared/ColorTile';
import { NumberField } from '../_shared/NumberField';
import { OutputPanel } from '../_shared/OutputPanel';
import { ToolLayout } from '../_shared/ToolLayout';
import { randomColorsMessages } from './messages';

const defaults = { count: 6, format: 'hex' };
const TILE_HEIGHT = 96;
const SHACKLE = {
  closed: 'M7 11V7a5 5 0 0 1 10 0v4',
  open: 'M7 11V7a5 5 0 0 1 9.6-2',
};

function LockIcon({ locked }: { locked: boolean }) {
  return (
    <SvgIcon fontSize="small" viewBox="0 0 24 24">
      <path
        d={locked ? SHACKLE.closed : SHACKLE.open}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="4" y="11" width="16" height="10" rx="2" />
    </SvgIcon>
  );
}

export default function RandomColorsTool() {
  const t = useMessages(randomColorsMessages);
  const locale = useLocale();
  const hydrated = useHydrated();
  const [state, update] = useUrlState(defaults);
  const count = clampCount(state.count);
  const format: ColorFormat = state.format === 'rgb' ? 'rgb' : 'hex';
  const [manual, setManual] = useState<Rgba[] | null>(null);
  const [locked, setLocked] = useState<ReadonlySet<number>>(new Set());

  const automatic = useMemo(
    () => (hydrated ? resizeColors([], count, cryptoBytes) : []),
    [hydrated, count],
  );
  const colors = manual ?? automatic;
  const paletteUrl = withBase(import.meta.env.BASE_URL, `${locale}/tools/web/palette/`);

  const onGenerate = useCallback(
    () => setManual(rerollColors(colors, locked, cryptoBytes)),
    [colors, locked],
  );

  const onCount = useCallback(
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const next = clampCount(Number(event.target.value));
      setManual(resizeColors(colors, next, cryptoBytes));
      setLocked((current) => new Set([...current].filter((index) => index < next)));
      update({ count: next });
    },
    [colors, update],
  );

  const toggleLock = (index: number) =>
    setLocked((current) => {
      const next = new Set(current);
      if (!next.delete(index)) next.add(index);
      return next;
    });

  return (
    <ToolLayout
      options={
        <>
          <ColorFormatToggle
            label={t.format}
            value={format}
            onChange={(next) => update({ format: next })}
          />
          <NumberField
            label={t.count}
            value={count}
            sx={{ width: 110 }}
            fullWidth={false}
            slotProps={{ htmlInput: { min: 1, max: MAX_COLORS } }}
            onChange={onCount}
          />
          <Button
            variant="contained"
            onClick={onGenerate}
            disabled={!hydrated || locked.size === colors.length}
          >
            {t.generate}
          </Button>
        </>
      }
      input={
        <Box
          sx={{
            display: 'grid',
            gap: 1.5,
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
          }}
        >
          {colors.length === 0 &&
            Array.from({ length: count }, (_, index) => (
              <Skeleton key={index} variant="rounded" height={TILE_HEIGHT + 38} />
            ))}
          {colors.map((color, index) => {
            const text = formatColor(color, format);
            return (
              <Box key={index}>
                <ColorTile
                  color={color}
                  text={text}
                  label={t.copy(text)}
                  sx={{
                    height: TILE_HEIGHT,
                    borderRadius: 1,
                    '@media (hover: hover)': { '&:hover': { transform: 'scale(1.03)' } },
                  }}
                >
                  {text}
                </ColorTile>
                <Stack
                  direction="row"
                  sx={{ height: 38, alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <IconButton
                    size="small"
                    color={locked.has(index) ? 'primary' : 'default'}
                    aria-label={t.lock(text)}
                    aria-pressed={locked.has(index)}
                    onClick={() => toggleLock(index)}
                  >
                    <LockIcon locked={locked.has(index)} />
                  </IconButton>
                  <Button
                    size="small"
                    aria-label={t.paletteFor(text)}
                    href={`${paletteUrl}?input=${encodeURIComponent(toHex(color))}`}
                  >
                    {t.palette}
                  </Button>
                </Stack>
              </Box>
            );
          })}
        </Box>
      }
      output={
        <OutputPanel
          label={t.colors}
          value={colors.map((color) => formatColor(color, format)).join('\n')}
        />
      }
    />
  );
}
