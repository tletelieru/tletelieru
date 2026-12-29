import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '~/i18n/react';
import StopwatchTool from './StopwatchTool';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('StopwatchTool', () => {
  it('runs, records laps, pauses and resets', () => {
    render(<StopwatchTool />);
    expect(screen.getByRole('button', { name: 'Lap' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled();
    click('Start');
    advance(2000);
    expect(screen.getByRole('timer')).toHaveTextContent('00:00:02.00');
    click('Lap');
    expect(screen.getByLabelText('Laps (number, split, total)')).toHaveValue(
      '1\t00:00:02.00\t00:00:02.00',
    );
    click('Pause');
    advance(5000);
    expect(screen.getByRole('timer')).toHaveTextContent('00:00:02.00');
    click('Resume');
    advance(1000);
    expect(screen.getByRole('timer')).toHaveTextContent('00:00:03.00');
    click('Reset');
    expect(screen.getByRole('timer')).toHaveTextContent('00:00:00.00');
    expect(screen.getByLabelText('Laps (number, split, total)')).toHaveValue('');
  });

  it('renders in Spanish', () => {
    render(
      <LocaleProvider locale="es">
        <StopwatchTool />
      </LocaleProvider>,
    );
    expect(screen.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument();
  });
});
