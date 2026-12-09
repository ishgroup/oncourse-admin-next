import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { worthSearching } from '../lists/useLater';
import { fakeServer } from '../test-server';
import { homeFor, questionFor, searchScope, SOURCES } from './findRecords';

afterEach(() => { vi.unstubAllGlobals(); });

const plainSearch = (entity: string, search: string) => {
  if (entity === 'Contact' && /sam/i.test(search)) return [{ id: '7', values: ['Sam', 'Lee', 'sam@example.test'] }];
  if (entity === 'Course' && /sam/i.test(search)) return [{ id: '9', values: ['Samba for Beginners', 'SAM'] }];
  if (entity === 'AbstractInvoice' && search === 'invoiceNumber == 1042') return [{ id: '55', values: ['1042', 'Sam Lee'] }];
  return [];
};
const contact = { id: 7, isCompany: false, firstName: 'Sam', lastName: 'Lee', email: 'sam@example.test', mobilePhone: null, homePhone: null, workPhone: null, street: null, suburb: null, state: null, postcode: null, birthDate: null, allowEmail: true, allowSms: true, allowPost: true, student: null, tutor: null, financialData: [] };
const open = (at = '/', more: object = {}) => { const calls = fakeServer({ plainSearch, single: { contact: { '7': contact } }, ...more }); render(<MemoryRouter initialEntries={[at]}><App /></MemoryRouter>); return calls; };
const palette = async () => { fireEvent.click(await screen.findByRole('button', { name: /^Search courses, classes, people/ })); return within(screen.getByRole('dialog', { name: 'Search' })); };
const asked = (calls: { url: string }[], entity: string) => calls.filter(call => call.url.includes(`/list/plain?entity=${entity}&`));

describe('the search in the top bar', () => {
  it('shows people and courses as you type, with no button to press', async () => {
    open();
    const box = await palette();
    fireEvent.change(box.getByRole('combobox'), { target: { value: 'sam' } });
    expect((await box.findByRole('option', { name: /Sam Lee · sam@example.test\s*Person/ }))).toBeTruthy();
    expect(box.getByRole('option', { name: /Samba for Beginners · SAM\s*Course/ })).toBeTruthy();
  });
  it('opens the record chosen', async () => {
    open();
    const box = await palette();
    fireEvent.change(box.getByRole('combobox'), { target: { value: 'sam' } });
    await box.findByRole('option', { name: /Sam Lee/ });
    fireEvent.keyDown(box.getByRole('combobox'), { key: 'Enter' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Sam Lee' })).toBeTruthy();
  });
  it('waits for typing to pause, so each letter is not a request', async () => {
    const calls = open();
    const box = await palette();
    for (const typed of ['s', 'sa', 'sam']) fireEvent.change(box.getByRole('combobox'), { target: { value: typed } });
    await box.findByRole('option', { name: /Sam Lee/ });
    expect(asked(calls, 'Contact')).toHaveLength(1);
  });
  it('finds an invoice by its whole number only, and still finds screens by name', async () => {
    const calls = open();
    const box = await palette();
    fireEvent.change(box.getByRole('combobox'), { target: { value: '1042' } });
    expect(await box.findByRole('option', { name: /Invoice 1042 · Sam Lee\s*Invoice/ })).toBeTruthy();
    fireEvent.change(box.getByRole('combobox'), { target: { value: 'timetable' } });
    expect(await box.findByRole('option', { name: /Timetable\s*Screen/ })).toBeTruthy();
    await new Promise(resolve => setTimeout(resolve, 400));
    expect(asked(calls, 'AbstractInvoice').map(call => decodeURIComponent(call.url))).toEqual([expect.stringContaining('search=invoiceNumber == 1042')]);
  });
  it('does not search a list the role may not open', async () => {
    const calls = open('/', { denied: ['Contact'] });
    const box = await palette();
    fireEvent.change(box.getByRole('combobox'), { target: { value: 'sam' } });
    await box.findByRole('option', { name: /Samba for Beginners/ });
    expect(asked(calls, 'Contact')).toEqual([]);
  });
});

describe('the top search follows where you are', () => {
  it('puts the kind of record the screen is about first, and says so', async () => {
    open('/list/courses');
    const box = await palette();
    expect(box.getByText('Courses first, because that is where you are. Everything else is underneath.')).toBeTruthy();
    fireEvent.change(box.getByRole('combobox'), { target: { value: 'sam' } });
    await box.findByRole('option', { name: /Sam Lee/ });
    expect(box.getAllByRole('option').map(option => option.textContent).slice(0, 2)).toEqual(['Samba for Beginners · SAMCourse', 'Sam Lee · sam@example.testPerson']);
  });
  it('asks for more of that kind than of the others', async () => {
    const calls = open('/list/courses');
    const box = await palette();
    fireEvent.change(box.getByRole('combobox'), { target: { value: 'sam' } });
    await box.findByRole('option', { name: /Sam Lee/ });
    expect(asked(calls, 'Course').at(-1)?.url).toContain('pageSize=8');
    expect(asked(calls, 'Contact').at(-1)?.url).toContain('pageSize=4');
  });
  it('knows which screens belong to which kind', () => {
    expect([homeFor('/list/contacts/7'), homeFor('/timetable'), homeFor('/desk'), homeFor('/'), homeFor('/list/rooms')]).toEqual(['contacts', 'classes', 'contacts', undefined, undefined]);
    expect(searchScope('/')).toBe('Searches people, courses, classes and invoice numbers.');
  });
});

describe('search rules', () => {
  it('quotes what was typed and needs two letters', () => {
    const people = SOURCES[0]!;
    expect(questionFor(people, 'o"brien')).toBe('firstName ~ "o\\"brien" or lastName ~ "o\\"brien" or email ~ "o\\"brien"');
    expect(questionFor(SOURCES[3]!, 'sam')).toBeUndefined();
    expect(questionFor(SOURCES[3]!, '12 or 1 == 1')).toBeUndefined();
    expect([worthSearching('s'), worthSearching(' sa ')]).toEqual([false, true]);
  });
});

describe('a list search', () => {
  it('narrows the list as you type', async () => {
    const calls = open('/list/contacts');
    const box = await screen.findByRole('searchbox');
    fireEvent.change(box, { target: { value: 'sam' } });
    await vi.waitFor(() => expect(asked(calls, 'Contact').some(call => decodeURIComponent(call.url.replace(/\+/g, ' ')).includes('~ "sam"'))).toBe(true), { timeout: 2000 });
  });
});
