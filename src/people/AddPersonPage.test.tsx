import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { BLANK_PERSON, likelySearch, newPersonBody, newPersonProblems } from './api';

afterEach(() => { vi.unstubAllGlobals(); });

const sam = { ...BLANK_PERSON, firstName: 'Sam', lastName: 'Lee', email: 'sam@example.test' };
const likelyPath = (form = sam) => `/list/plain?entity=Contact&columns=firstName,lastName,email,mobilePhone,suburb&search=${encodeURIComponent(likelySearch(form))}&pageSize=8`;
type Call = { url: string; method: string; body?: unknown };
const open = (rows: object[] = [], more: object = {}) => { const calls = fakeServer({ gets: { [likelyPath()]: { rows } }, ...more }); render(<MemoryRouter initialEntries={['/people/new']}><App /></MemoryRouter>); return calls; };
const adds = (calls: Call[]) => calls.filter(call => call.url === '/a/v1/list/entity/contact' && call.method === 'POST');
const fill = async () => {
  await userEvent.type(await screen.findByLabelText('First name'), 'Sam');
  await userEvent.type(screen.getByLabelText('Last name'), 'Lee');
  await userEvent.type(screen.getByLabelText(/Email address/), 'sam@example.test');
  await userEvent.click(screen.getByRole('button', { name: 'Check and add' }));
};

describe('adding a person', () => {
  it('looks for the same person first and saves nothing until the answer is read', async () => {
    const calls = open();
    await fill();
    const check = within(await screen.findByRole('group', { name: 'Check before you add' }));
    expect(check.getByText('No one with this name or email is in onCourse.')).toBeTruthy();
    expect(adds(calls)).toHaveLength(0);
    await userEvent.click(check.getByRole('button', { name: 'Add Sam Lee' }));
    expect(await screen.findByRole('heading', { name: 'Sam Lee has been added' })).toBeTruthy();
    expect(adds(calls).map(call => call.body)).toEqual([newPersonBody(sam)]);
    expect(screen.getByRole('link', { name: 'Open their record' }).getAttribute('href')).toBe('/list/contacts/950');
    expect(screen.getByRole('link', { name: 'Enrol them at the front desk' }).getAttribute('href')).toBe('/desk?contact=950');
  });

  it('shows who may be the same person and adds only when told they are not', async () => {
    const calls = open([{ id: '71', values: ['Sam', 'Lee', 'sam@example.test', '0400 000 000', 'Morwell'] }]);
    await fill();
    const check = within(await screen.findByRole('group', { name: 'Check before you add' }));
    expect(check.getByText(/Someone who may be the same person is already in onCourse\./)).toBeTruthy();
    expect(check.getByRole('link', { name: 'Sam Lee' }).getAttribute('href')).toBe('/list/contacts/71');
    expect(adds(calls)).toHaveLength(0);
    await userEvent.click(check.getByRole('button', { name: 'None of these: add Sam Lee' }));
    await screen.findByRole('heading', { name: 'Sam Lee has been added' });
    expect(adds(calls)).toHaveLength(1);
  });

  it('says so when the check could not be made, and still lets the person be added', async () => {
    fakeServer({});
    render(<MemoryRouter initialEntries={['/people/new']}><App /></MemoryRouter>);
    await fill();
    expect(await screen.findByText(/The check for an existing record could not be made\./)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add Sam Lee' })).toBeTruthy();
  });

  it('needs a name and nothing else, and says what is wrong beside the field', async () => {
    const calls = open();
    await userEvent.type(await screen.findByLabelText(/Email address/), 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: 'Check and add' }));
    expect(screen.getByText('Enter a first name.')).toBeTruthy();
    expect(screen.getByText('This does not look like an email address.')).toBeTruthy();
    expect(calls.some(call => call.url.includes('/list/plain'))).toBe(false);
  });

  it('says nothing was saved on a refusal, and does not claim either way when no answer comes', async () => {
    open([], { contactTrouble: 'The email address is not valid.' });
    await fill();
    await userEvent.click(await screen.findByRole('button', { name: 'Add Sam Lee' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Nothing was saved. The email address is not valid.');
    expect((screen.getByLabelText('First name') as HTMLInputElement).value).toBe('Sam');
  });

  it('does not claim either way when no answer comes back', async () => {
    open([], { contactTrouble: 'lost' });
    await fill();
    await userEvent.click(await screen.findByRole('button', { name: 'Add Sam Lee' }));
    expect((await screen.findByRole('alert')).textContent).toContain('it is not known whether Sam Lee was added');
  });
});

describe('new person rules', () => {
  it('sends the existing client’s own starting values, and a student only when ticked', () => {
    const body = newPersonBody({ ...sam, mobile: ' 0400 111 222 ', student: false });
    expect(body).toMatchObject({ id: 0, firstName: 'Sam', lastName: 'Lee', mobilePhone: '0400 111 222', isCompany: false, allowEmail: true, allowSms: false, allowPost: false, student: null, tutor: null, tags: [], customFields: {} });
    expect(newPersonBody(sam).student).toMatchObject({ disabilityType: 'Not stated', indigenousStatus: 'Not stated', isOverseasClient: false });
    expect('tfn' in body || 'usi' in (newPersonBody(sam).student ?? {})).toBe(false);
  });
  it('quotes what was typed so it can only be searched for', () => {
    expect(likelySearch({ ...BLANK_PERSON, firstName: 'A"b', lastName: String.raw`O\x` })).toBe(String.raw`((firstName ~ "A\"b" and lastName ~ "O\\x")) and isCompany is false`);
  });
  it('refuses a birth date in the future and an odd phone number', () => {
    const today = new Date(2026, 11, 7);
    expect(newPersonProblems({ ...sam, birthDate: '2027-01-01', mobile: 'call me' }, today)).toEqual({ birthDate: 'A date of birth cannot be in the future.', mobile: 'A phone number can hold digits, spaces and a leading plus.' });
    expect(newPersonProblems({ ...sam, birthDate: '1990-05-01', mobile: '+61 400 111 222' }, today)).toEqual({});
  });
});
