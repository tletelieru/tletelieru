import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '~/i18n/react';
import { playAlarm } from '~/lib/alarm';
import TimerTool from './TimerTool';

vi.mock('~/lib/alarm', () => ({
  notify: vi.fn(),
  playAlarm: vi.fn(),
  requestNotifications: vi.fn(async () => false),
  unlockAlarm: vi.fn(),
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  document.title = 'Timer page';
});

afterEach(() => {
  vi.useRealTimers();
});

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const clock = () => screen.getByRole('timer').textContent;

describe('TimerTool', () => {
  it('counts down, shows the time in the title and rings', () => {
    render(<TimerTool />);
    click('1 min');
    click('Start');
    advance(10_000);
    expect(clock()).toBe('00:00:50');
    expect(document.title).toBe('00:00:50 · Time left');
    expect(screen.getByLabelText('Minutes')).toBeDisabled();
    advance(50_000);
    expect(clock()).toBe('00:00:00');
    expect(screen.getByRole('alert')).toHaveTextContent('Time is up');
    expect(playAlarm).toHaveBeenCalledOnce();
    expect(document.title).toBe('Timer page');
  });

  it('pauses, adds a minute and resets', () => {
    render(<TimerTool />);
    click('1 min');
    click('Start');
    advance(20_000);
    click('Pause');
    advance(90_000);
    expect(clock()).toBe('00:00:40');
    click('+1 min');
    expect(clock()).toBe('00:01:40');
    click('Resume');
    click('+1 min');
    advance(100_000);
    expect(clock()).toBe('00:01:00');
    expect(playAlarm).not.toHaveBeenCalled();
    click('Reset');
    expect(clock()).toBe('00:01:00');
    advance(200_000);
    expect(playAlarm).not.toHaveBeenCalled();
  });

  it('stays silent with the sound off', () => {
    window.history.replaceState(null, '', '/?duration=5&sound=0');
    render(<TimerTool />);
    expect(clock()).toBe('00:00:05');
    click('Start');
    advance(5000);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(playAlarm).not.toHaveBeenCalled();
  });

  it('explains blocked notifications in Spanish', async () => {
    render(
      <LocaleProvider locale="es">
        <TimerTool />
      </LocaleProvider>,
    );
    await act(async () => fireEvent.click(screen.getByLabelText('Notificación')));
    expect(screen.getByRole('alert')).toHaveTextContent('bloqueó las notificaciones');
  });
});
