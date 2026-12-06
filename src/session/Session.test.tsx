import { render, screen, waitFor } from '@testing-library/react';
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

  it('shows a signed-out person the sign-in page and nothing of the client', async () => {
    fakeServer({ session: 'out' });
    renderAt('/areas');
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Use the existing onCourse sign-in page' }).getAttribute('href')).toBe('/login');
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

describe('opening quickly', () => {
  it('opens after one answer from the server, without waiting for every permission', async () => {
    fakeServer({ stallAccess: true });
    renderAt('/');
    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeTruthy();
    expect(screen.getByText('Alex Nguyen')).toBeTruthy();
  });

  it('still hides what the role does not allow once the remaining answers arrive', async () => {
    fakeServer({ denied: ['AbstractInvoice'] });
    renderAt('/area/finance');
    await screen.findByRole('heading', { level: 1, name: 'Finance' });
    await waitFor(() => expect(screen.queryByText('Invoices')).toBeNull());
    expect(screen.getAllByText('Payments In').length).toBeGreaterThan(0);
  });
});
