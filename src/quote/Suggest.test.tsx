import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { suggestClasses, SUGGESTED } from './api';

afterEach(() => { vi.unstubAllGlobals(); });

const SUGGEST = 'isCancelled is false and isActive is true and startDateTime >= today';
const suggestPath = `/list/plain?entity=CourseClass&columns=course.name,uniqueCode,startDateTime,feeIncGst,placesLeft,course.id,course.allowWaitingLists&search=${encodeURIComponent(SUGGEST)}&pageSize=12&sortings=startDateTime&ascending=true`;
const row = (id: number, name: string, code: string, left: string | null) => ({ id: String(id), values: [name, code, '2027-02-08T07:00:00.000Z', '165.00', left] });
const rows = [row(200, 'Barista Basics', 'BAR-3', '3'), row(201, 'First Aid', 'FA-14', '0'), row(202, 'Excel Essentials', 'EXC-2', null), row(203, 'Sourdough', 'SD-1', '5')];
const gets = { [suggestPath]: { rows }, '/preference/payment/type': [] };
const open = (more: Record<string, unknown> = {}) => { const calls = fakeServer({ gets: { ...gets, ...more } }); render(<MemoryRouter initialEntries={['/quote']}><App /></MemoryRouter>); return calls; };
const classBox = () => screen.findByRole('searchbox', { name: 'Find a class' });

describe('suggested classes', () => {
  it('offers upcoming classes with places left when the class box is clicked, before anything is typed', async () => {
    const calls = open();
    const box = await classBox();
    expect(calls.some(call => call.url.includes('startDateTime'))).toBe(false);
    fireEvent.focus(box);
    const list = within(await screen.findByRole('list', { name: 'Starting soon, with places left' }));
    expect(list.getAllByRole('listitem').map(item => item.textContent?.replace(/Add$/, ''))).toEqual([expect.stringContaining('Barista Basics'), expect.stringContaining('Excel Essentials'), expect.stringContaining('Sourdough')]);
    expect(list.queryByText(/First Aid/)).toBeNull();
  });
  it('adds a suggested class with its own button', async () => {
    open();
    fireEvent.focus(await classBox());
    const list = within(await screen.findByRole('list', { name: 'Starting soon, with places left' }));
    fireEvent.click(list.getAllByRole('button', { name: 'Add' })[0]!);
    // Once added it is marked in the list, and can be taken off again from what was chosen.
    expect(await list.findByText('Added')).toBeTruthy();
    expect(list.getAllByRole('button', { name: 'Add' })).toHaveLength(2);
  });
  it('gives way to the search once something is typed', async () => {
    open();
    const box = await classBox();
    fireEvent.focus(box);
    await screen.findByRole('list', { name: 'Starting soon, with places left' });
    fireEvent.change(box, { target: { value: 'ba' } });
    expect(screen.queryByRole('list', { name: 'Starting soon, with places left' })).toBeNull();
  });
  it('shows nothing extra, and no error, when suggestions cannot be read', async () => {
    open({ [suggestPath]: undefined });
    fireEvent.focus(await classBox());
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(screen.queryByRole('list', { name: 'Starting soon, with places left' })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('never suggests people', async () => {
    const calls = open();
    fireEvent.focus(await screen.findByRole('searchbox', { name: 'Find a person' }));
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(calls.filter(call => call.url.includes('entity=Contact'))).toEqual([]);
  });
  it('asks for classes that are open, not cancelled and not started, soonest first, and drops full ones', async () => {
    fakeServer({ gets });
    expect((await suggestClasses()).map(item => item.code)).toEqual(['BAR-3', 'EXC-2', 'SD-1']);
    expect(SUGGESTED).toBe(6);
  });
});
