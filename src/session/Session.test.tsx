import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';

afterEach(() => vi.unstubAllGlobals());

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);

describe('sign-in and permissions', () => {
  it('shows nothing of the client until the server confirms who is signed in', async () => {
    fakeServer();
    renderAt('/');
    expect(screen.getByRole('status').textContent).toContain('One moment');
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(await screen.findByText('Alex Nguyen')).toBeTruthy();
  });

  it('sends a signed-out person to the existing onCourse sign-in', async () => {
    fakeServer({ session: 'out' });
    renderAt('/areas');
    const link = await screen.findByRole('link', { name: 'Sign in to onCourse' });
    expect(link.getAttribute('href')).toBe('/login');
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('says so and offers a retry when onCourse cannot be reached, after trying again for a few seconds', async () => {
    fakeServer({ session: 'down' });
    renderAt('/');
    await screen.findByRole('heading', { name: 'onCourse could not be reached' }, { timeout: 8000 });
    fakeServer();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Alex Nguyen')).toBeTruthy();
  }, 15000);

  it('hides functions the server says the user may not open, everywhere they would appear', async () => {
    fakeServer({ denied: ['AbstractInvoice', 'PaymentIn'] });
    renderAt('/area/finance');
    await screen.findByRole('heading', { level: 1, name: 'Finance' });
    const titles = [...screen.getByRole('main').querySelectorAll('a.function-link')].map(link => link.textContent ?? '');
    expect(titles.some(title => title.startsWith('Invoices'))).toBe(false);
    expect(titles.some(title => title.startsWith('Quotes'))).toBe(false);
    expect(titles.some(title => title.startsWith('Payments In'))).toBe(false);
    expect(titles.some(title => title.startsWith('Payments Out'))).toBe(true);

    const user = userEvent.setup();
    await user.keyboard('{Control>}k{/Control}');
    await user.type(screen.getByRole('combobox'), 'invoices');
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('keeps functions with no record type behind them, such as Preferences', async () => {
    fakeServer({ denied: ['Course', 'CourseClass', 'Contact'] });
    renderAt('/area/setup');
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    expect(screen.getByRole('link', { name: /Preferences/ })).toBeTruthy();
  });
});
