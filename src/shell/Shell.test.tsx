import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { LISTS } from '../lists/definitions';
import { FUNCTIONS } from '../registry';
import { fakeServer } from '../test-server';
import { addressHere } from './here';

beforeEach(() => { fakeServer(); });
afterEach(() => vi.unstubAllGlobals());

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);

describe('shell', () => {
  it('groups the menu by job, with All areas and existing onCourse at the foot', async () => {
    renderAt('/');
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    const groups = within(nav).getAllByRole('group').map(group => [group.querySelector('.nav-group-title')?.textContent, [...group.querySelectorAll('a')].map(link => link.firstChild?.textContent)]);
    expect(groups).toEqual([
      ['Teach', ['Courses', 'Classes', 'Timetable']],
      ['Front desk', ['Front desk', 'Contacts', 'Enrolments']],
      ['Training', ['Outcomes', 'Certificates']],
      ['Money', ['Invoices', 'Payments']],
      ['Grow', ['Marketing', 'Automation']]
    ]);
    const links = [...nav.querySelectorAll('a')].map(link => link.textContent);
    expect(links[0]).toBe('Dashboard');
    expect(links.slice(-2)).toEqual(['All areas', 'Existing onCourse']);
    expect(screen.queryByRole('group', { name: 'View for' })).toBeNull();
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
  it('shows an area page with its places as tabs', async () => {
    renderAt('/area/finance');
    const heading = await screen.findByRole('heading', { level: 1, name: 'Finance' });
    expect(heading.closest('.band')?.getAttribute('data-area')).toBe('finance');
    expect(within(screen.getByRole('navigation', { name: 'In Finance' })).getByRole('link', { name: 'Invoices' })).toBeTruthy();
    expect([...document.querySelectorAll('.crumb li')].map(step => step.textContent).join(' / ')).toBe('All areas / Finance');
  });

  it('says where you are in the top bar and marks the place in the menu while you are in a list', async () => {
    renderAt('/list/invoices');
    expect(await screen.findByRole('heading', { level: 1, name: 'Invoices' })).toBeTruthy();
    expect([...document.querySelectorAll('.crumb li')].map(step => step.textContent).join(' / ')).toBe('Money / Invoices');
    expect(screen.getByRole('navigation', { name: 'Main' }).querySelector('a[aria-current]')?.textContent).toBe('Invoices');
    expect(screen.queryByRole('navigation', { name: 'In Finance' })).toBeNull();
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
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Classes' }));
    expect(await screen.findByRole('heading', { name: 'Your session has ended' })).toBeTruthy();
    expect(screen.getByLabelText('Password')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Use the existing onCourse sign-in page' }).getAttribute('href')).toBe('/login');
  });

  describe('for a front-line role, which may enrol and may not see the accounts', () => {
    const titles = () => [...screen.getByRole('navigation', { name: 'Main' }).querySelectorAll('a')].map(link => link.textContent);

    it('opens on the front desk, and the menu leaves out what the role may not open', async () => {
      fakeServer({ denied: ['Account', 'AccountTransaction', 'Banking', 'AbstractInvoice', 'PaymentIn'] });
      renderAt('/');
      expect(await screen.findByRole('heading', { level: 1, name: 'Front desk' })).toBeTruthy();
      await waitFor(() => expect(titles()).toContain('Contacts'));
      expect(titles()).not.toContain('Invoices');
      expect(titles()).not.toContain('Payments');
      expect(screen.queryByText('Money')).toBeNull();
    });

    it('still reaches the dashboard when it is chosen from the menu', async () => {
      fakeServer({ denied: ['Account'] });
      renderAt('/');
      await screen.findByRole('heading', { level: 1, name: 'Front desk' });
      await userEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Dashboard' }));
      expect(await screen.findByRole('region', { name: 'Needs you' })).toBeTruthy();
    });

    it('leaves out a list the role may not open', async () => {
      fakeServer({ denied: ['Account', 'Enrolment'] });
      renderAt('/areas');
      await screen.findByRole('heading', { level: 1, name: 'All areas' });
      // Without Enrolment the role cannot enrol either, so it is not a front-line role and keeps the full menu.
      await waitFor(() => expect(titles()).not.toContain('Front desk'));
      expect(titles()).toContain('Classes');
    });
  });

  it('opens on Today for a role that sees the accounts, with the front desk one entry down', async () => {
    renderAt('/');
    expect(await screen.findByRole('region', { name: 'Needs you' })).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1, name: 'Front desk' })).toBeNull();
  });
});

