import { useCallback, useRef, useState } from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import Tooltip from '@mui/material/Tooltip';
import type { SxProps, Theme } from '@mui/material/styles';
import { useMessages } from '~/i18n/react';
import { trackToolEvent } from '~/lib/analytics';
import { relativeLuminance, toHex, type Rgba } from '~/lib/tools/color';
import { sharedMessages } from './messages';
import { useToolSlug } from './ToolContext';

interface ColorTileProps {
  color: Rgba;
  text: string;
  label: string;
  copiedText?: string;
  children?: string;
  sx?: SxProps<Theme>;
}

export function ColorTile({ color, text, label, copiedText, children, sx }: ColorTileProps) {
  const t = useMessages(sharedMessages);
  const slug = useToolSlug();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  const hint = copied ? t.copied : text;

  const copy = useCallback(async () => {
    await navigator.clipboard.writeText(text);
    trackToolEvent('copied', slug);
    setCopied(true);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1500);
  }, [text, slug]);

  return (
    <Tooltip title={children ? '' : hint} placement="top" disableInteractive>
      <ButtonBase
        aria-label={label}
        onClick={copy}
        sx={[
          {
            width: '100%',
            minWidth: 0,
            overflow: 'hidden',
            fontSize: '0.75rem',
            fontWeight: 600,
            bgcolor: toHex(color),
            color: relativeLuminance(color) > 0.179 ? '#000' : '#fff',
            transition:
              'transform 165ms cubic-bezier(0.4, 0, 0.2, 1), border-radius 380ms cubic-bezier(0.4, 0, 0.2, 1), background-color 500ms linear',
            '@media (hover: hover)': {
              '&:hover': { transform: 'scale(1.15)', boxShadow: 3, zIndex: 1 },
            },
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
            '&:focus-visible': { outline: '2px solid', outlineOffset: -4 },
          },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      >
        {copied ? (copiedText ?? t.copied) : children}
      </ButtonBase>
    </Tooltip>
  );
}
