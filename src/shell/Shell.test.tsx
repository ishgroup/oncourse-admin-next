import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from '../App';
import { AREAS, FUNCTIONS } from '../registry';

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);

describe('shell', () => {
  it('shows Today, the nine areas and All areas in the navigation', () => {
    renderAt('/');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    const titles = [...nav.querySelectorAll('a')].map(link => link.textContent);
    expect(titles).toEqual(['Today', ...AREAS.map(area => area.title), 'All areas', 'Existing onCourse']);
    expect(AREAS).toHaveLength(9);
  });

  it('lists every function on All areas, each opening its existing screen', () => {
    renderAt('/areas');
    const main = screen.getByRole('main');
    const links = [...main.querySelectorAll<HTMLAnchorElement>('a.function-link')];
    expect(links).toHaveLength(FUNCTIONS.length);
    expect(links.map(link => link.getAttribute('href')).sort()).toEqual(FUNCTIONS.map(entry => entry.legacyPath).sort());
  });

  it('sends an unknown area to All areas', () => {
    renderAt('/area/not-an-area');
    expect(screen.getByRole('heading', { level: 1, name: 'All areas' })).toBeTruthy();
  });

  it('opens search with Ctrl K, filters as you type, and closes with Escape', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.keyboard('{Control>}k{/Control}');
    const input = screen.getByRole('combobox');
    await user.type(input, 'timetable');
    expect(screen.getByRole('option', { name: /Timetable/ })).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
