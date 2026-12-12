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

  it('hides settings, automation and security from a role the server would refuse there', async () => {
    fakeServer({ deniedAsks: ['POST /preference', 'GET /user', 'POST /list/entity/script', 'POST /tag', 'POST /integration', 'GET /export/avetmiss8'] });
    renderAt('/area/setup');
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    const titles = () => [...screen.getByRole('main').querySelectorAll('a.function-link')].map(link => link.textContent ?? '');
    await waitFor(() => expect(titles().some(title => title.startsWith('Preferences'))).toBe(false));
    for (const gone of ['Security', 'Automation', 'Scripts', 'Tags', 'Checklists', 'Integrations']) expect(titles().some(title => title.startsWith(gone))).toBe(false);
    // What the server did not refuse stays, and so does what needs no permission.
    expect(titles().some(title => title.startsWith('Custom fields'))).toBe(true);
    expect(titles().some(title => title.startsWith('Change my password'))).toBe(true);

    const user = userEvent.setup();
    await user.keyboard('{Control>}k{/Control}');
    await user.type(screen.getByRole('combobox'), 'security');
    expect(screen.queryByRole('option', { name: /Security/ })).toBeNull();
  });

  it('never starts one person from the answers remembered for another', async () => {
    // Someone restricted used this screen, then another person signed in through the existing client, which
    // does not clear what this client remembered. The remaining answers never arrive, so only memory could hide.
    const kept = (who: string) => sessionStorage.setItem('oncourse-next.listAccess.v2', JSON.stringify({ who, access: { PaymentOut: false } }));
    const titles = () => [...screen.getByRole('main').querySelectorAll('a.function-link')].map(link => link.textContent ?? '');

    fakeServer({ user: { firstName: 'Ada', lastName: 'Admin' }, stallAccess: true });
    kept('Fran Desk');
    const first = renderAt('/area/finance');
    await screen.findByRole('heading', { level: 1, name: 'Finance' });
    expect(titles().some(title => title.startsWith('Payments Out'))).toBe(true);
    first.unmount();

    // The same person coming back does start from their own answers.
    fakeServer({ user: { firstName: 'Ada', lastName: 'Admin' }, stallAccess: true });
    kept('Ada Admin');
    renderAt('/area/finance');
    await screen.findByRole('heading', { level: 1, name: 'Finance' });
    expect(titles().some(title => title.startsWith('Payments Out'))).toBe(false);
    sessionStorage.clear();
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
