import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';

afterEach(() => { vi.unstubAllGlobals(); });

const room = () => ({ id: 5, name: 'Kitchen 2', seatedCapacity: 12, siteId: 4, directions: 'Past reception, second door.', facilities: null, virtualRoomUrl: null, rules: [{ id: 1, kept: true }], tags: [2], documents: [], customFields: {} });
const open = (more: object = {}) => { const calls = fakeServer({ single: { room: { '5': room() } }, ...more }); render(<MemoryRouter initialEntries={['/list/rooms/5']}><App /></MemoryRouter>); return calls; };
const section = async () => within((await screen.findByRole('heading', { level: 2, name: 'The room' })).closest('section') as HTMLElement);
const puts = (calls: { method: string; url: string; body?: unknown }[]) => calls.filter(call => call.method === 'PUT' && call.url === '/a/v1/list/entity/room/5');

describe('changing a room', () => {
  it('saves new seats and facilities, sending the rest back as it came', async () => {
    const calls = open();
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText('Seats'), { target: { value: '16' } });
    fireEvent.change(part.getByLabelText(/^Facilities/), { target: { value: 'Six espresso machines.' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    await part.findByRole('status');
    expect(puts(calls)[0]?.body).toEqual({ ...room(), seatedCapacity: 16, facilities: 'Six espresso machines.' });
    expect(screen.getByText('Six espresso machines.')).toBeTruthy();
  });
  it('renames the page', async () => {
    open();
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText('Name'), { target: { value: 'Training kitchen' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Training kitchen' })).toBeTruthy();
  });
  it('will not send a room with no name or a negative number of seats', async () => {
    const calls = open();
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText('Name'), { target: { value: '' } });
    fireEvent.change(part.getByLabelText('Seats'), { target: { value: '-2' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    expect(part.getByText('Enter name.')).toBeTruthy();
    expect(part.getByText('Enter a whole number, 0 or more.')).toBeTruthy();
    expect(puts(calls)).toHaveLength(0);
  });
  it('offers no Change to a role that may not change rooms', async () => {
    open({ readOnly: ['Room'] });
    const part = await section();
    await vi.waitFor(() => expect(part.queryByRole('button', { name: 'Change' })).toBeNull());
  });
});
