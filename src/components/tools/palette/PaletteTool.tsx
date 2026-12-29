import { useCallback, useMemo } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useMessages } from '~/i18n/react';
import { parseColor, toHex, type Rgba } from '~/lib/tools/color';
import {
  buildPalettes,
  exportFormats,
  exportPalettes,
  formatColor,
  paletteGroups,
  paletteIds,
  tones,
  type ColorFormat,
  type ExportFormat,
  type TonalPalette,
} from '~/lib/tools/palette';
import { cryptoBytes, randomColor } from '~/lib/tools/random-colors';
import { useUrlState } from '~/lib/url-state';
import { ColorFormatToggle } from '../_shared/ColorFormatToggle';
import { ColorTile } from '../_shared/ColorTile';
import { InputPanel } from '../_shared/InputPanel';
import { OutputPanel } from '../_shared/OutputPanel';
import { ToolLayout } from '../_shared/ToolLayout';
import { ColorPicker } from './ColorPicker';
import { paletteMessages } from './messages';

const placeholder = '#7b4fa6';
const fallback: Rgba = { r: 123, g: 79, b: 166, a: 1 };
const defaults = { input: '', format: 'hex', export: 'css', scope: 'all' };
const descending = [...tones].reverse();
const grid = { display: 'grid', gridTemplateColumns: 'repeat(10, minmax(0, 48px))' };

function PaletteRow({ palette, format }: { palette: TonalPalette; format: ColorFormat }) {
  const t = useMessages(paletteMessages);
  return (
    <Box sx={grid}>
      {[...palette.colors].reverse().map(({ tone, color }) => {
        const text = formatColor(color, format);
        const base = tone === palette.base;
        return (
          <ColorTile
            key={tone}
            color={color}
            text={text}
            label={t.tile(t.rows[palette.id], tone, text, base)}
            copiedText="✓"
            sx={{ aspectRatio: '1', borderRadius: base ? '50%' : 0 }}
          />
        );
      })}
    </Box>
  );
}

export default function PaletteTool() {
  const t = useMessages(paletteMessages);
  const [state, update] = useUrlState(defaults);
  const parsed = useMemo(
    () => (state.input.trim() ? parseColor(state.input) : null),
    [state.input],
  );
  const failed = parsed !== null && !parsed.ok;
  const color = parsed?.ok ? parsed.color : fallback;
  const palettes = useMemo(() => buildPalettes(color), [color]);
  const format: ColorFormat = state.format === 'rgb' ? 'rgb' : 'hex';
  const exportFormat: ExportFormat =
    exportFormats.find((candidate) => candidate === state.export) ?? 'css';
  const scope = paletteIds.find((id) => id === state.scope) ?? 'all';
  const selected = palettes.filter(({ id }) => scope === 'all' || id === scope);

  const onInput = useCallback((input: string) => update({ input }), [update]);
  const onRandom = useCallback(() => update({ input: toHex(randomColor(cryptoBytes)) }), [update]);

  return (
    <ToolLayout
      options={
        <>
          <Button variant="contained" onClick={onRandom}>
            {t.random}
          </Button>
          <ColorFormatToggle
            label={t.format}
            value={format}
            onChange={(next) => update({ format: next })}
          />
        </>
      }
      input={
        <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 3 }}>
          <ColorPicker color={color} palette={palettes[0] as TonalPalette} onChange={onInput} />
          <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
            <InputPanel
              label={t.color}
              placeholder={placeholder}
              value={state.input}
              onChange={onInput}
              minRows={1}
            />
          </Box>
        </Stack>
      }
      output={
        <Stack spacing={3}>
          {failed && !parsed.ok && <Alert severity="error">{t.error(parsed.error)}</Alert>}
          {paletteGroups.map(({ id, rows }) => (
            <Stack
              key={id}
              spacing={0.5}
              role="group"
              aria-label={t.groups[id]}
              sx={{ opacity: failed ? 0.4 : 1 }}
            >
              <Typography variant="subtitle2">{t.groups[id]}</Typography>
              {palettes
                .filter((palette) => rows.some((row) => row === palette.id))
                .map((palette) => (
                  <PaletteRow key={palette.id} palette={palette} format={format} />
                ))}
              <Box sx={grid} aria-hidden>
                {descending.map((tone) => (
                  <Typography
                    key={tone}
                    variant="caption"
                    color="text.secondary"
                    sx={{ textAlign: 'center' }}
                  >
                    {tone}
                  </Typography>
                ))}
              </Box>
            </Stack>
          ))}
          <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
            <TextField
              select
              label={t.scope}
              value={scope}
              fullWidth={false}
              sx={{ width: 200 }}
              onChange={(event) => update({ scope: event.target.value })}
            >
              <MenuItem value="all">{t.all}</MenuItem>
              {paletteIds.map((id) => (
                <MenuItem key={id} value={id}>
                  {t.rows[id]}
                </MenuItem>
              ))}
            </TextField>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={exportFormat}
              aria-label={t.exportAs}
              onChange={(_, next: ExportFormat | null) => {
                if (next) update({ export: next });
              }}
            >
              {exportFormats.map((id) => (
                <ToggleButton key={id} value={id}>
                  {t.exports[id]}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Stack>
          <OutputPanel
            label={t.exported}
            value={failed ? '' : exportPalettes(selected, exportFormat, format)}
          />
        </Stack>
      }
    />
  );
}
