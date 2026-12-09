import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';

afterEach(() => { vi.unstubAllGlobals(); });

const room = { id: 5, name: 'Kitchen 2', seatedCapacity: 12, siteId: 4, directions: null, facilities: null, virtualRoomUrl: null };
const open = (at: string) => { fakeServer({ single: { room: { '5': room } } }); render(<MemoryRouter initialEntries={[at]}><App /></MemoryRouter>); };
const trail = () => within(screen.getByRole('navigation', { name: 'Where you are' }));

describe('a way back', () => {
  it('shows where a page outside the menu sits, with links up', async () => {
    open('/list/rooms/5');
    await screen.findByRole('heading', { level: 1, name: 'Kitchen 2' });
    expect(trail().getByRole('link', { name: 'Rooms' }).getAttribute('href')).toBe('/list/rooms');
    expect(trail().getByRole('link', { name: 'All areas' }).getAttribute('href')).toBe('/areas');
  });
  it('offers no Back on the first screen, since nothing is behind it', async () => {
    open('/list/rooms/5');
    await screen.findByRole('heading', { level: 1, name: 'Kitchen 2' });
    expect(screen.queryByRole('button', { name: 'Back to the previous screen' })).toBeNull();
  });
  it('goes back to the screen you came from, not just up to the list', async () => {
    open('/list/rooms/5');
    await screen.findByRole('heading', { level: 1, name: 'Kitchen 2' });
    fireEvent.click(trail().getByRole('link', { name: 'All areas' }));
    await screen.findByRole('heading', { level: 1, name: 'All areas' });
    fireEvent.click(screen.getByRole('button', { name: 'Back to the previous screen' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Kitchen 2' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Back to the previous screen' })).toBeNull();
  });
  it('marks the last step as the current page', async () => {
    open('/areas');
    await screen.findByRole('heading', { level: 1, name: 'All areas' });
    expect(trail().getByText('All areas').closest('li')?.getAttribute('aria-current')).toBe('page');
  });
});
