import Typography from '@mui/material/Typography';

export function ClockDisplay({ label, value }: { label: string; value: string }) {
  return (
    <Typography
      component="div"
      role="timer"
      aria-label={label}
      sx={{
        fontSize: 'clamp(2.25rem, 11vw, 5rem)',
        fontWeight: 600,
        lineHeight: 1.2,
        fontVariantNumeric: 'tabular-nums',
        textAlign: 'center',
        py: 2,
      }}
    >
      {value}
    </Typography>
  );
}
