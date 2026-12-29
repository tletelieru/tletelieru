import { useCallback, useState } from 'react';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useMessages } from '~/i18n/react';
import { useTicker } from '~/lib/ticker';
import {
  addLap,
  elapsedAt,
  formatElapsed,
  formatLaps,
  idleStopwatch,
  pauseStopwatch,
  startStopwatch,
} from '~/lib/tools/stopwatch';
import { ClockDisplay } from '../_shared/ClockDisplay';
import { OutputPanel } from '../_shared/OutputPanel';
import { ToolLayout } from '../_shared/ToolLayout';
import { stopwatchMessages } from './messages';

const TICK_MS = 40;

export default function StopwatchTool() {
  const t = useMessages(stopwatchMessages);
  const [state, setState] = useState(idleStopwatch);
  const running = state.startedAt !== null;
  const now = useTicker(running, TICK_MS);
  const elapsed = elapsedAt(state, now);
  const untouched = !running && state.accumulated === 0;
  const idleLabel = untouched ? t.start : t.resume;

  const onToggle = useCallback(() => {
    const time = Date.now();
    setState((current) =>
      current.startedAt === null ? startStopwatch(current, time) : pauseStopwatch(current, time),
    );
  }, []);

  const onLap = useCallback(() => {
    const time = Date.now();
    setState((current) => addLap(current, time));
  }, []);

  const onReset = useCallback(() => setState(idleStopwatch), []);

  return (
    <ToolLayout
      input={
        <Stack spacing={1}>
          <ClockDisplay label={t.time} value={formatElapsed(elapsed)} />
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'center' }}>
            <Button variant="contained" onClick={onToggle} sx={{ minWidth: 112 }}>
              {running ? t.pause : idleLabel}
            </Button>
            <Button variant="outlined" onClick={onLap} disabled={!running}>
              {t.lap}
            </Button>
            <Button variant="outlined" onClick={onReset} disabled={untouched}>
              {t.reset}
            </Button>
          </Stack>
        </Stack>
      }
      output={<OutputPanel label={t.laps} value={formatLaps(state.laps)} snippet={false} />}
    />
  );
}
