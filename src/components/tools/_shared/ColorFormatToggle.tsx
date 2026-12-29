import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import type { ColorFormat } from '~/lib/tools/palette';

interface ColorFormatToggleProps {
  label: string;
  value: ColorFormat;
  onChange: (value: ColorFormat) => void;
}

export function ColorFormatToggle({ label, value, onChange }: ColorFormatToggleProps) {
  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      value={value}
      aria-label={label}
      onChange={(_, next: ColorFormat | null) => {
        if (next) onChange(next);
      }}
    >
      <ToggleButton value="hex">HEX</ToggleButton>
      <ToggleButton value="rgb">RGB</ToggleButton>
    </ToggleButtonGroup>
  );
}
