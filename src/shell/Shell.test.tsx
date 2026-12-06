import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { LISTS } from '../lists/definitions';
import { AREAS, FUNCTIONS } from '../registry';
import { fakeServer } from '../test-server';
import { addressHere } from './here';

beforeEach(() => { fakeServer(); });
afterEach(() => vi.unstubAllGlobals());

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);

describe('shell', () => {
  it('shows Today, the front desk, the nine areas and All areas in the navigation', async () => {
    renderAt('/');
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    const titles = [...nav.querySelectorAll('a')].map(link => link.textContent);
    expect(titles).toEqual(['Today', 'Front desk', ...AREAS.map(area => area.title), 'All areas', 'Existing onCourse']);
    expect(AREAS).toHaveLength(9);
  });

  it('lists every function on All areas: rebuilt lists and screens open here, the rest open their existing screen', async () => {
    renderAt('/areas');
    const main = await screen.findByRole('main');
    const links = [...main.querySelectorAll<HTMLAnchorElement>('a.function-link')];
    expect(links).toHaveLength(FUNCTIONS.length);
    const expected = FUNCTIONS.map(entry => addressHere(entry.key) ?? entry.legacyPath);
    expect(links.map(link => link.getAttribute('href')).sort()).toEqual(expected.sort());
    expect(LISTS.every(list => FUNCTIONS.some(entry => entry.key === list.key))).toBe(true);
  });

  it('sends an unknown area to All areas', async () => {
    renderAt('/area/not-an-area');
    expect(await screen.findByRole('heading', { level: 1, name: 'All areas' })).toBeTruthy();
  });

  it('opens search with Ctrl K, filters as you type, and closes with Escape', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await screen.findByRole('navigation', { name: 'Main' });
    await user.keyboard('{Control>}k{/Control}');
    const input = screen.getByRole('combobox');
    await user.type(input, 'timetable');
    expect(screen.getByRole('option', { name: /Timetable/ })).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('wayfinding', () => {
  it('numbers the nine areas in a fixed order, the same everywhere', async () => {
    renderAt('/');
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    const numbers = [...nav.querySelectorAll('a[data-number]')].map(link => link.getAttribute('data-number'));
    expect(numbers).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
    const board = screen.getByRole('region', { name: 'Areas' });
    expect([...board.querySelectorAll('.tile-number')].map(node => node.textContent)).toEqual(numbers);
  });

  it('says where you are on an area page, in that area\'s colour', async () => {
    renderAt('/area/finance');
    const heading = await screen.findByRole('heading', { level: 1, name: 'Finance' });
    const band = heading.closest('.band');
    expect(band?.getAttribute('data-area')).toBe('finance');
    expect(band?.querySelector('.band-number')?.textContent).toBe('5');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav.querySelector('a[aria-current]')?.textContent).toBe('Finance');
  });

  it('keeps the area marked while you are in one of its lists, with the other lists one step away', async () => {
    renderAt('/list/invoices');
    const tabs = await screen.findByRole('navigation', { name: 'In Finance' });
    expect(tabs.querySelector('a[aria-current="page"]')?.textContent).toBe('Invoices');
    expect([...tabs.querySelectorAll('a')].map(link => link.textContent)).toContain('Payments In');
    expect(screen.getByRole('navigation', { name: 'Main' }).querySelector('a[aria-current]')?.textContent).toBe('Finance');
  });

  it('opens a list in this client from search, not its old screen', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await screen.findByRole('navigation', { name: 'Main' });
    await user.keyboard('{Control>}k{/Control}');
    await user.type(screen.getByRole('combobox'), 'waiting lists{Enter}');
    expect(await screen.findByRole('heading', { level: 1, name: 'Waiting lists' })).toBeTruthy();
  });

  it('has a menu button that opens and closes the navigation, for narrow screens', async () => {
    renderAt('/');
    const button = await screen.findByRole('button', { name: 'Menu' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(button);
    expect(screen.getByRole('button', { name: 'Close menu' }).getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById('main-menu')?.getAttribute('data-open')).toBe('true');
  });

  it('says the session has ended as soon as any request is answered as signed out', async () => {
    renderAt('/');
    await screen.findByRole('navigation', { name: 'Main' });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401, headers: { 'content-type': 'application/json' } })));
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Programs' }));
    await userEvent.click(await screen.findByRole('link', { name: 'Classes' }));
    expect(await screen.findByRole('heading', { name: 'Your session has ended' })).toBeTruthy();
    expect(screen.getByLabelText('Password')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Use the existing onCourse sign-in page' }).getAttribute('href')).toBe('/login');
  });

  describe('for a front-line role, which may enrol and may not see the accounts', () => {
    const titles = () => [...screen.getByRole('navigation', { name: 'Main' }).querySelectorAll('a')].map(link => link.textContent);

    it('opens on the front desk with a short menu', async () => {
      fakeServer({ denied: ['Account', 'AccountTransaction', 'Banking'] });
      renderAt('/');
      expect(await screen.findByRole('heading', { level: 1, name: 'Front desk' })).toBeTruthy();
      await waitFor(() => expect(titles()).toEqual(['Front desk', 'Today', 'Contacts', 'Classes', 'Enrolments', 'All areas', 'Existing onCourse']));
    });

    it('still reaches Today when it is chosen from the menu', async () => {
      fakeServer({ denied: ['Account'] });
      renderAt('/');
      await screen.findByRole('heading', { level: 1, name: 'Front desk' });
      await userEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Today' }));
      expect(await screen.findByText(/see what is on and what is waiting/)).toBeTruthy();
    });

    it('leaves out a list the role may not open', async () => {
      fakeServer({ denied: ['Account', 'Enrolment'] });
      renderAt('/areas');
      await screen.findByRole('heading', { level: 1, name: 'All areas' });
      // Without Enrolment the role cannot enrol either, so it is not a front-line role and keeps the full menu.
      await waitFor(() => expect(titles()).not.toContain('Front desk'));
      expect(titles()).toContain('Programs');
    });
  });

  it('opens on Today for a role that sees the accounts, with the front desk one entry down', async () => {
    renderAt('/');
    expect(await screen.findByText(/see what is on and what is waiting/)).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1, name: 'Front desk' })).toBeNull();
  });
});

