import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import { useMessages } from '~/i18n/react';
import { notify, playAlarm, requestNotifications, unlockAlarm } from '~/lib/alarm';
import { useTicker } from '~/lib/ticker';
import {
  clampSeconds,
  extendTimer,
  formatCountdown,
  joinDuration,
  remainingAt,
  splitDuration,
  timerPresets,
  type TimerState,
} from '~/lib/tools/timer';
import { useUrlState } from '~/lib/url-state';
import { ClockDisplay } from '../_shared/ClockDisplay';
import { NumberField } from '../_shared/NumberField';
import { ToolLayout } from '../_shared/ToolLayout';
import { timerMessages } from './messages';

const defaults = { duration: 300, sound: true };
const units = ['hours', 'minutes', 'seconds'] as const;
const unitMax = { hours: 99, minutes: 59, seconds: 59 };
const TICK_MS = 200;
const MINUTE_MS = 60_000;

export default function TimerTool() {
  const t = useMessages(timerMessages);
  const [settings, update] = useUrlState(defaults);
  const [state, setState] = useState<TimerState>({ status: 'idle' });
  const [notification, setNotification] = useState<'off' | 'on' | 'blocked'>('off');
  const alertsRef = useRef({ sound: true, notification: false });
  const finishRef = useRef<number | undefined>(undefined);
  const duration = clampSeconds(settings.duration);
  const parts = splitDuration(duration);
  const running = state.status === 'running';
  const active = running || state.status === 'paused';
  const now = useTicker(running, TICK_MS);
  const clock = formatCountdown(remainingAt(state, duration * 1000, now));

  useEffect(() => {
    if (!running) return;
    const original = document.title;
    return () => {
      document.title = original;
    };
  }, [running]);

  useEffect(() => {
    if (running) document.title = `${clock} · ${t.time}`;
  }, [running, clock, t.time]);

  useEffect(() => () => window.clearTimeout(finishRef.current), []);

  const run = useCallback(
    (endsAt: number) => {
      window.clearTimeout(finishRef.current);
      finishRef.current = window.setTimeout(() => {
        setState({ status: 'done' });
        if (alertsRef.current.sound) playAlarm();
        if (alertsRef.current.notification) void notify(t.done, formatCountdown(duration * 1000));
      }, endsAt - Date.now());
      setState({ status: 'running', endsAt });
    },
    [duration, t],
  );

  const onToggle = useCallback(() => {
    const time = Date.now();
    if (state.status === 'running') {
      window.clearTimeout(finishRef.current);
      setState({ status: 'paused', remaining: remainingAt(state, 0, time) });
      return;
    }
    alertsRef.current.sound = settings.sound;
    unlockAlarm();
    run(
      time +
        remainingAt(state.status === 'done' ? { status: 'idle' } : state, duration * 1000, time),
    );
  }, [state, settings.sound, run, duration]);

  const onReset = useCallback(() => {
    window.clearTimeout(finishRef.current);
    setState({ status: 'idle' });
  }, []);

  const onAddMinute = useCallback(() => {
    if (state.status === 'running') run(state.endsAt + MINUTE_MS);
    else if (state.status === 'paused') setState(extendTimer(state, MINUTE_MS));
    else update({ duration: clampSeconds(duration + 60) });
  }, [state, run, update, duration]);

  const onPart = useCallback(
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setState({ status: 'idle' });
      update({
        duration: joinDuration({ ...parts, [event.target.name]: Number(event.target.value) }),
      });
    },
    [parts, update],
  );

  const onSound = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      alertsRef.current.sound = event.target.checked;
      if (event.target.checked) unlockAlarm();
      update({ sound: event.target.checked });
    },
    [update],
  );

  const onNotification = useCallback(async (event: ChangeEvent<HTMLInputElement>) => {
    const wanted = event.target.checked;
    const allowed = wanted && (await requestNotifications());
    alertsRef.current.notification = allowed;
    if (allowed) setNotification('on');
    else setNotification(wanted ? 'blocked' : 'off');
  }, []);

  const idleLabel = state.status === 'paused' ? t.resume : t.start;

  return (
    <ToolLayout
      options={
        <>
          {units.map((unit) => (
            <NumberField
              key={unit}
              name={unit}
              label={t[unit]}
              value={parts[unit]}
              disabled={active}
              sx={{ width: 100 }}
              fullWidth={false}
              slotProps={{ htmlInput: { min: 0, max: unitMax[unit] } }}
              onChange={onPart}
            />
          ))}
          <Stack direction="row" spacing={1} role="group" aria-label={t.presets}>
            {timerPresets.map((minutes) => (
              <Button
                key={minutes}
                size="small"
                variant="outlined"
                disabled={active}
                onClick={() => {
                  setState({ status: 'idle' });
                  update({ duration: minutes * 60 });
                }}
              >
                {t.preset(minutes)}
              </Button>
            ))}
          </Stack>
        </>
      }
      input={
        <Stack spacing={1}>
          <ClockDisplay label={t.time} value={clock} />
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'center' }}>
            <Button
              variant="contained"
              onClick={onToggle}
              disabled={duration === 0 && !active}
              sx={{ minWidth: 112 }}
            >
              {running ? t.pause : idleLabel}
            </Button>
            <Button variant="outlined" onClick={onAddMinute}>
              {t.addMinute}
            </Button>
            <Button variant="outlined" onClick={onReset} disabled={state.status === 'idle'}>
              {t.reset}
            </Button>
          </Stack>
        </Stack>
      }
      output={
        <Stack spacing={1}>
          <Stack direction="row" spacing={2} sx={{ justifyContent: 'center' }}>
            <FormControlLabel
              control={<Switch checked={settings.sound} onChange={onSound} />}
              label={t.sound}
            />
            <FormControlLabel
              control={<Switch checked={notification === 'on'} onChange={onNotification} />}
              label={t.notification}
            />
          </Stack>
          {notification === 'blocked' && <Alert severity="warning">{t.blocked}</Alert>}
          {state.status === 'done' && <Alert severity="success">{t.done}</Alert>}
        </Stack>
      }
    />
  );
}
