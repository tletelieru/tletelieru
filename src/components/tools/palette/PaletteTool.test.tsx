import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '~/i18n/react';
import PaletteTool from './PaletteTool';

const exported = (label = 'Export') =>
  (screen.getByRole('textbox', { name: label }) as HTMLTextAreaElement).value;

describe('PaletteTool', () => {
  it('shows the four groups with ten tones per row', () => {
    render(<PaletteTool />);
    const tiles = (name: string) =>
      within(screen.getByRole('group', { name })).getAllByRole('button').length;
    expect(tiles('Primary')).toBe(10);
    expect(tiles('Complementary')).toBe(10);
    expect(tiles('Analogous')).toBe(20);
    expect(tiles('Triadic')).toBe(20);
  });

  it('copies a tone', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    render(<PaletteTool />);
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Primary 400: copy #7b4fa6 (base)' })),
    );
    expect(writeText).toHaveBeenCalledWith('#7b4fa6');
    vi.unstubAllGlobals();
  });

  it('reads the color from the URL and exports it', () => {
    window.history.replaceState(null, '', '/?input=%23336699&scope=primary');
    render(<PaletteTool />);
    expect(exported()).toContain('#336699');
    expect(exported()).not.toContain('complementary');
    fireEvent.click(screen.getByRole('button', { name: 'MUI' }));
    expect(exported()).toContain("main: '#336699'");
  });

  it('picks a random color and reports invalid ones', () => {
    window.history.replaceState(null, '', '/');
    render(
      <LocaleProvider locale="es">
        <PaletteTool />
      </LocaleProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Al azar' }));
    const input = screen.getByRole('textbox', { name: 'Color primario' });
    expect((input as HTMLTextAreaElement).value).toMatch(/^#[0-9a-f]{6}$/);
    fireEvent.change(input, { target: { value: 'nope' } });
    expect(screen.getByRole('alert')).toHaveTextContent('"nope" no es un color.');
    expect(exported('Exportación')).toBe('');
  });

  it('uses a tone as the new primary color', () => {
    window.history.replaceState(null, '', '/?input=%237b4fa6');
    render(<PaletteTool />);
    fireEvent.click(screen.getByRole('button', { name: 'Use tone 800 as the primary color' }));
    const input = screen.getByRole('textbox', { name: 'Primary color' }) as HTMLTextAreaElement;
    expect(input.value).not.toBe('#7b4fa6');
    expect(exported()).toContain(input.value);
  });

  it('changes intensity by dragging and with the keyboard', () => {
    window.history.replaceState(null, '', '/?input=%23ff0000');
    render(<PaletteTool />);
    const input = screen.getByRole('textbox', { name: 'Primary color' }) as HTMLTextAreaElement;
    const panel = screen.getByRole('slider', { name: 'Saturation and brightness' });
    panel.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
    fireEvent.pointerDown(panel, { clientX: 100, clientY: 0, buttons: 1 });
    expect(input.value).toBe('#ff8080');
    fireEvent.pointerMove(panel, { clientX: 200, clientY: 50, buttons: 1 });
    expect(input.value).toBe('#800000');
    fireEvent.pointerMove(panel, { clientX: 0, clientY: 0, buttons: 0 });
    expect(input.value).toBe('#800000');
    fireEvent.keyDown(panel, { key: 'ArrowUp', shiftKey: true });
    expect(input.value).toBe('#990000');
  });

  it('keeps the hue while the color passes through gray', () => {
    window.history.replaceState(null, '', '/?input=%230000ff');
    render(<PaletteTool />);
    const input = screen.getByRole('textbox', { name: 'Primary color' }) as HTMLTextAreaElement;
    const panel = screen.getByRole('slider', { name: 'Saturation and brightness' });
    panel.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
    fireEvent.pointerDown(panel, { clientX: 0, clientY: 0, buttons: 1 });
    expect(input.value).toBe('#ffffff');
    fireEvent.pointerMove(panel, { clientX: 200, clientY: 0, buttons: 1 });
    expect(input.value).toBe('#0000ff');
    fireEvent.change(screen.getByRole('slider', { name: 'Hue' }), { target: { value: 120 } });
    expect(input.value).toBe('#00ff00');
  });
});
