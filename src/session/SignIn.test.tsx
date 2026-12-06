import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { readAnswer, signInBody } from './signIn';

afterEach(() => { vi.unstubAllGlobals(); });

// An invented password for the stand-in server. It is not a real one for anything.
const RIGHT = 'invented-for-tests';
type Call = { url: string; method: string; body?: unknown };
const open = (signIn: object = {}, path = '/list/classes') => { const calls = fakeServer({ session: 'out', signIn: { password: RIGHT, ...signIn } }); render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>); return calls; };
const attempts = (calls: Call[]) => calls.filter(call => call.url === '/a/v1/login' && call.method === 'PUT').map(call => call.body as Record<string, unknown>);
const enter = async (password = RIGHT) => {
  await userEvent.type(await screen.findByLabelText('Email address'), ' alex@example.test ');
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
};

describe('signing in on the new client', () => {
  it('signs in with email and password and opens the page that was asked for', async () => {
    const calls = open();
    await enter();
    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeTruthy();
    expect(await screen.findByRole('heading', { level: 1, name: 'Classes' })).toBeTruthy();
    expect(attempts(calls)).toEqual([{ login: 'alex@example.test', password: RIGHT, eulaAccess: false }]);
  });

  it('keeps the password out of the address, out of storage and out of the page once signed in', async () => {
    const calls = open();
    await enter();
    await screen.findByRole('navigation', { name: 'Main' });
    expect(calls.some(call => call.url.includes(RIGHT))).toBe(false);
    expect(JSON.stringify({ ...sessionStorage }) + JSON.stringify({ ...localStorage })).not.toContain(RIGHT);
    expect(document.body.innerHTML).not.toContain(RIGHT);
    expect(calls.filter(call => JSON.stringify(call.body ?? '').includes(RIGHT)).map(call => `${call.method} ${call.url}`)).toEqual(['PUT /a/v1/login']);
  });

  it('says a wrong password plainly, clears it, and keeps the email', async () => {
    open();
    await enter('not-the-one');
    expect((await screen.findByRole('alert')).textContent).toBe('That email and password do not match.');
    expect((screen.getByLabelText('Password') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('Email address') as HTMLInputElement).value).toBe(' alex@example.test ');
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('passes on the reason the server gives when an account is locked or disabled', async () => {
    open({ refuses: 'User is disabled. Please contact onCourse Administrator.' });
    await enter();
    expect((await screen.findByRole('alert')).textContent).toBe('User is disabled. Please contact onCourse Administrator.');
  });

  it('asks for the authenticator code, says when it is wrong, and signs in with the right one', async () => {
    const calls = open({ asks: ['code'], code: 246810 });
    await enter();
    expect(await screen.findByRole('heading', { name: 'Enter your code' })).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Six-digit code'), '111111');
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect((await screen.findByRole('alert')).textContent).toContain('That code was not accepted');
    await userEvent.type(screen.getByLabelText('Six-digit code'), '246810');
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeTruthy();
    expect(attempts(calls).map(body => body.token)).toEqual([undefined, 111111, 246810]);
  });

  it('signs out another session only after the person agrees', async () => {
    const calls = open({ asks: ['elsewhere'] });
    await enter();
    expect(await screen.findByRole('heading', { name: 'You are signed in somewhere else' })).toBeTruthy();
    expect(attempts(calls).some(body => body.kickOut)).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in here instead' }));
    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeTruthy();
    expect(attempts(calls).map(body => body.kickOut)).toEqual([undefined, true]);
  });

  it('accepts the licence only when the box is ticked, and remembers it through the next step', async () => {
    const calls = open({ asks: ['licence', 'elsewhere'] });
    await enter();
    expect(await screen.findByRole('heading', { name: 'Licence agreement' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Read the licence agreement' }).getAttribute('href')).toBe('https://www.ish.com.au/licence');
    const accept = screen.getByRole('button', { name: 'Accept and sign in' }) as HTMLButtonElement;
    expect(accept.disabled).toBe(true);
    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(accept);
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in here instead' }));
    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeTruthy();
    expect(attempts(calls).map(body => [body.eulaAccess, body.kickOut])).toEqual([[false, undefined], [true, undefined], [true, true]]);
  });

  it('offers two-step sign-in and skips it only when the person says not now', async () => {
    const calls = open({ asks: ['offer'] });
    await enter();
    expect(await screen.findByRole('heading', { name: 'Two-step sign-in is not set up' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Set it up in existing onCourse' }).getAttribute('href')).toBe('/login');
    await userEvent.click(screen.getByRole('button', { name: 'Not now, sign in' }));
    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeTruthy();
    expect(attempts(calls).map(body => body.skipTfa)).toEqual([undefined, true]);
  });

  it('hands a forced password change to the existing page, and never sends a new password itself', async () => {
    const calls = open({ asks: ['change'] });
    await enter();
    expect(await screen.findByRole('heading', { name: 'One more step first' })).toBeTruthy();
    expect(screen.getByText('Your password must be changed before you can sign in.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Go to the existing sign-in page' }).getAttribute('href')).toBe('/login');
    expect(attempts(calls).every(body => !('newPassword' in body) && !('secretCode' in body))).toBe(true);
  });

  it('says it could not reach onCourse, and does not claim to have signed in', async () => {
    fakeServer({ session: 'out' });
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);
    await enter();
    expect((await screen.findByRole('alert')).textContent).toContain('you are not signed in');
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('signs out from the menu and returns to the sign-in page', async () => {
    const calls = open();
    await enter();
    const menu = await screen.findByRole('navigation', { name: 'Main' });
    await userEvent.click(within(menu).getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeTruthy();
    expect(calls.some(call => call.url === '/a/v1/logout' && call.method === 'PUT')).toBe(true);
    expect(sessionStorage.length).toBe(0);
  });
});

describe('reading the sign-in service', () => {
  it('treats only an explicit success as signed in', () => {
    expect(readAnswer(true, { loginStatus: 'Login successful' })).toEqual({ step: 'in' });
    expect(readAnswer(false, { loginStatus: 'Login successful' })).toEqual({ step: 'unreachable' });
    expect(readAnswer(true, {})).toEqual({ step: 'unreachable' });
    expect(readAnswer(true, null)).toEqual({ step: 'unreachable' });
  });
  it('opens a licence link only when it is an https address', () => {
    expect(readAnswer(false, { loginStatus: 'Eula required', eulaUrl: 'javascript:alert(1)' })).toEqual({ step: 'licence', link: null });
  });
  it('sends a code only when it is six digits', () => {
    expect(signInBody({ login: 'a', password: 'b', code: '12345' })).toEqual({ login: 'a', password: 'b', eulaAccess: false });
    expect(signInBody({ login: 'a', password: 'b', code: '012345' }).token).toBe(12345);
  });
});
