import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LocaleProvider } from '~/i18n/react';
import RandomColorsTool from './RandomColorsTool';

const lines = (label = 'Colors') =>
  (screen.getByLabelText(label) as HTMLTextAreaElement).value.split('\n');

describe('RandomColorsTool', () => {
  it('generates hex colors and switches to rgb', () => {
    render(<RandomColorsTool />);
    expect(lines()).toHaveLength(6);
    for (const line of lines()) expect(line).toMatch(/^#[0-9a-f]{6}$/);
    fireEvent.click(screen.getByRole('button', { name: 'RGB' }));
    for (const line of lines()) expect(line).toMatch(/^rgb\(\d+ \d+ \d+\)$/);
  });

  it('keeps locked colors and changes the rest', () => {
    render(<RandomColorsTool />);
    const before = lines();
    fireEvent.click(screen.getByRole('button', { name: `Lock ${before[0]}` }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate again' }));
    expect(lines()[0]).toBe(before[0]);
    expect(lines().slice(1)).not.toEqual(before.slice(1));
  });

  it('keeps the current colors when asking for more', () => {
    render(<RandomColorsTool />);
    const before = lines();
    fireEvent.change(screen.getByLabelText('How many'), { target: { value: '8' } });
    expect(lines()).toHaveLength(8);
    expect(lines().slice(0, 6)).toEqual(before);
  });

  it('links each color to the palette tool in Spanish', () => {
    render(
      <LocaleProvider locale="es">
        <RandomColorsTool />
      </LocaleProvider>,
    );
    const [first = ''] = lines('Colores');
    expect(screen.getByRole('link', { name: `Paleta para ${first}` })).toHaveAttribute(
      'href',
      expect.stringContaining(`es/tools/web/palette/?input=${encodeURIComponent(first)}`),
    );
  });
});
