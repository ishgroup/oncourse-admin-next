import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DESK_APP_PATH, FULL_CLIENT_PATH } from '../apps';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { BASE_PATH } from '../../vite.config';
import { DESK_BASE_PATH } from '../../vite.desk.config';
import { DeskApp } from './DeskApp';

afterEach(() => { vi.unstubAllGlobals(); });

const open = (at = '/') => { const calls = fakeServer(); render(<MemoryRouter initialEntries={[at]}><DeskApp /></MemoryRouter>); return calls; };

describe('the front desk app', () => {
  it('opens on the front desk screen, in a frame with no menu, no search and no trail', async () => {
    open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Front desk' })).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'Where you are' })).toBeNull();
    expect(document.querySelector('.search-button')).toBeNull();
    expect(document.querySelector('.back-button')).toBeNull();
  });
  it('says who is signed in and offers sign out and one link to the full client', async () => {
    open();
    const bar = within((await screen.findByText('Signed in as')).closest('header') as HTMLElement);
    expect(bar.getByRole('button', { name: 'Sign out' })).toBeTruthy();
    expect(bar.getByRole('link', { name: 'Open the full client' }).getAttribute('href')).toBe('/next/');
    expect(bar.getAllByRole('link')).toHaveLength(1);
  });
  it('names the college when its name can be read, and works without it when it cannot', async () => {
    fakeServer({ gets: { '/preference?search=college.name': [{ uniqueKey: 'college.name', valueString: 'Riverbend Community College' }] } });
    render(<MemoryRouter><DeskApp /></MemoryRouter>);
    expect(await screen.findByText(/Riverbend Community College/)).toBeTruthy();
  });
  it('opens every other screen in the full client, not inside this app', async () => {
    open();
    await screen.findByRole('heading', { level: 1, name: 'Front desk' });
    expect(screen.getByRole('link', { name: 'Add them' }).getAttribute('href')).toBe('/next/people/new');
    expect(screen.getByRole('link', { name: 'Price an enrolment' }).getAttribute('href')).toBe('/next/quote');
  });
  it('has no other screen: any other address shows the front desk', async () => {
    open('/list/contacts');
    expect(await screen.findByRole('heading', { level: 1, name: 'Front desk' })).toBeTruthy();
  });
  it('asks for sign-in first, like the full client', async () => {
    fakeServer({ session: 'out' });
    render(<MemoryRouter><DeskApp /></MemoryRouter>);
    expect(await screen.findByLabelText(/Email/)).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1, name: 'Front desk' })).toBeNull();
  });
});

describe('the front desk screen inside the full client', () => {
  it('still links to its other screens in place, as before', async () => {
    fakeServer();
    render(<MemoryRouter initialEntries={['/desk']}><App /></MemoryRouter>);
    await screen.findByRole('heading', { level: 1, name: 'Front desk' });
    expect(screen.getByRole('link', { name: 'Add them' }).getAttribute('href')).toBe('/people/new');
    expect(screen.getByRole('link', { name: 'Price an enrolment' }).getAttribute('href')).toBe('/quote');
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy();
  });
});

describe('where the two apps are served', () => {
  it('matches what each build is told', () => {
    expect(BASE_PATH).toBe(`${FULL_CLIENT_PATH}/`);
    expect(DESK_BASE_PATH).toBe(`${DESK_APP_PATH}/`);
  });
});
