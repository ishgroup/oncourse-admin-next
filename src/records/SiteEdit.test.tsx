import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';

afterEach(() => { vi.unstubAllGlobals(); });

const site = () => ({
  id: 4, name: 'Morwell campus', isAdministrationCentre: true, isVirtual: false, isShownOnWeb: true, street: '1 High St', suburb: 'Morwell', state: 'VIC', postcode: '3840',
  country: { id: 1, name: 'Australia' }, timezone: 'Australia/Melbourne', longitude: 146.39, latitude: -38.23, kioskUrl: null, drivingDirections: null, publicTransportDirections: 'Bus 20 stops outside.',
  specialInstructions: null, tags: [3], rooms: [{ id: 5, name: 'Kitchen 2', seatedCapacity: 12, virtualRoomUrl: null }, { id: 6, name: 'Room 1', seatedCapacity: 20, virtualRoomUrl: null }],
  documents: [], rules: [{ id: 9, kept: true }], customFields: { parking: 'Street' }
});
const open = (more: object = {}) => { const calls = fakeServer({ single: { site: { '4': site() } }, ...more }); render(<MemoryRouter initialEntries={['/list/sites/4']}><App /></MemoryRouter>); return calls; };
const section = async () => within((await screen.findByRole('heading', { level: 2, name: 'The site' })).closest('section') as HTMLElement);
const puts = (calls: { method: string; url: string; body?: unknown }[]) => calls.filter(call => call.method === 'PUT' && call.url === '/a/v1/list/entity/site/4');

describe('changing a site', () => {
  it('saves a new address and directions, sending the rooms and the rest back as they came', async () => {
    const calls = open();
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText(/^Street/), { target: { value: '3 High St' } });
    fireEvent.change(part.getByLabelText(/^Driving/), { target: { value: 'Car park behind the library.' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    await part.findByRole('status');
    expect(puts(calls)[0]?.body).toEqual({ ...site(), street: '3 High St', drivingDirections: 'Car park behind the library.' });
    expect(part.getByText('3 High St, Morwell VIC 3840, Australia')).toBeTruthy();
    expect(screen.getByText('Car park behind the library.')).toBeTruthy();
  });
  it('says which fields it will save and offers nothing about rooms, time zone or whether the site is online', async () => {
    open();
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    expect(part.queryByLabelText(/Time zone|Online|Room|Latitude|Administration/)).toBeNull();
    fireEvent.change(part.getByLabelText('Shown on the website'), { target: { value: 'no' } });
    expect(part.getByText('Saves Shown on the website. Nothing else changes.')).toBeTruthy();
  });
  it('renames the page', async () => {
    open();
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText('Name'), { target: { value: 'Morwell main campus' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Morwell main campus' })).toBeTruthy();
  });
  it('will not send a site with no name', async () => {
    const calls = open();
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText('Name'), { target: { value: ' ' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    expect(part.getByText('Enter name.')).toBeTruthy();
    expect(puts(calls)).toHaveLength(0);
  });
  it('says nothing was saved, with the reason, when the server refuses', async () => {
    open({ putTrouble: { site: 'The name of the site must be unique.' } });
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText('Name'), { target: { value: 'Warragul campus' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    expect((await part.findByRole('alert')).textContent).toContain('Nothing was saved. The name of the site must be unique.');
    expect(screen.getByRole('heading', { level: 1, name: 'Morwell campus' })).toBeTruthy();
  });
  it('does not try again when no answer comes back', async () => {
    const calls = open({ putTrouble: { site: 'lost' } });
    const part = await section();
    fireEvent.click(part.getByRole('button', { name: 'Change' }));
    fireEvent.change(part.getByLabelText(/^Suburb/), { target: { value: 'Traralgon' } });
    fireEvent.click(part.getByRole('button', { name: 'Save' }));
    await part.findByRole('alert');
    expect(puts(calls)).toHaveLength(1);
  });
  it('offers no Change to a role that may not change sites', async () => {
    open({ readOnly: ['Site'] });
    const part = await section();
    await vi.waitFor(() => expect(part.queryByRole('button', { name: 'Change' })).toBeNull());
  });
});
