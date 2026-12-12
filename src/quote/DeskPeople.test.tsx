import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { enterPicks, initialsOf, personSearch, personSearchText, reachProblem } from './deskRules';

afterEach(() => { vi.unstubAllGlobals(); });

const peoplePath = (typed: string) => `/list/plain?entity=Contact&columns=firstName,lastName,email,mobilePhone&search=${encodeURIComponent(`(${personSearch(typed)}) and isCompany is false`)}&pageSize=8`;
const owingPath = (ids: number[]) => `/list/plain?entity=Invoice&columns=contact.id,amountOwing&search=${encodeURIComponent(`contact.id in (${ids.join(',')}) and amountOwing > 0`)}&pageSize=200`;
const sam = { id: '70', values: ['Sam', 'Lee', 'sam@example.test', '0400555209'] };
const sam2 = { id: '72', values: ['Sam', 'Leeson', null, '0411000111'] };
const kim = { id: '71', values: ['Kim', 'Tran', null, null] };
const open = (gets: object) => { const calls = fakeServer({ gets: { '/preference/payment/type': [], ...gets } }); render(<MemoryRouter initialEntries={['/desk']}><App /></MemoryRouter>); return calls; };
const type = async (text: string) => userEvent.type(await screen.findByRole('searchbox', { name: 'Find the person' }), text);
const chosen = () => [...document.querySelectorAll('.quote-chosen strong')].map(item => item.textContent);

describe('the person search, as rules', () => {
  it('searches a phone number without its spaces, dashes or brackets', () => {
    expect([personSearchText(' 0400 555 209 '), personSearchText('(03) 5555-1234'), personSearchText('+61 400 555 209')]).toEqual(['0400555209', '0355551234', '+61400555209']);
  });
  it('leaves a name or an email as typed', () => {
    expect([personSearchText(' Sam Lee '), personSearchText('sam@example.test')]).toEqual(['Sam Lee', 'sam@example.test']);
  });
  it('looks in first name, last name, email and mobile', () => {
    expect(personSearch('sam')).toBe('firstName ~ "sam" or lastName ~ "sam" or email ~ "sam" or mobilePhone ~ "sam"');
  });
  it('also reads two words as a first name and a last name', () => {
    expect(personSearch('Sam Lee')).toContain('or (firstName ~ "Sam" and lastName ~ "Lee")');
    expect(personSearch('Mary Jo Van Dyke')).toContain('or (firstName ~ "Mary" and lastName ~ "Jo Van Dyke")');
  });
  it('quotes what was typed, so it can only be searched for', () => {
    expect(personSearch('x" or id > "0')).toContain('firstName ~ "x\\" or id > \\"0"');
    expect(personSearch('  ')).toBeUndefined();
  });
  it('Enter picks only when there is exactly one match', () => {
    expect([enterPicks(['a']), enterPicks(['a', 'b']), enterPicks([])]).toEqual(['a', undefined, undefined]);
  });
  it('makes initials for the badge', () => {
    expect([initialsOf('Sam Lee'), initialsOf('  mei  chen wong '), initialsOf('Cher'), initialsOf('')]).toEqual(['SL', 'MC', 'C', '?']);
  });
  it('someone new needs a mobile or an email', () => {
    expect([reachProblem('', ''), reachProblem('0400', ''), reachProblem('', 'a@b.test')]).toEqual(['Enter a mobile or an email, so the college can reach them.', undefined, undefined]);
  });
});

describe('finding the person at the front desk', () => {
  it('shows nobody until staff search', async () => {
    open({});
    await screen.findByRole('searchbox', { name: 'Find the person' });
    expect(screen.queryByRole('list', { name: 'People found' })).toBeNull();
    expect(screen.queryByText(/Recent students/)).toBeNull();
  });
  it('shows each match with the details that tell two people of one name apart, and what they owe', async () => {
    open({ [peoplePath('sam')]: { rows: [sam, sam2] }, [owingPath([70, 72])]: { rows: [{ id: '1', values: ['72', '100.00'] }, { id: '2', values: ['72', '13.50'] }] } });
    await type('sam');
    const rows = within(await screen.findByRole('list', { name: 'People found' })).getAllByRole('listitem');
    expect(rows.map(row => row.textContent)).toEqual(['SLSam Leesam@example.test · 0400555209Select', 'SLSam Leeson0411000111$113.50 owingSelect']);
  });
  it('still shows people when the role may not see invoices', async () => {
    open({ [peoplePath('kim')]: { rows: [kim] } });
    await type('kim');
    const row = within(await screen.findByRole('list', { name: 'People found' })).getByRole('listitem');
    expect(row.textContent).toBe('KTKim TranNo email or mobile recordedSelect');
  });
  it('finds a person by a mobile typed with spaces', async () => {
    open({ [peoplePath('0400 555 209')]: { rows: [sam] } });
    await type('0400 555 209');
    expect(await screen.findByRole('button', { name: 'Select Sam Lee' })).toBeTruthy();
  });
  it('Select chooses the person and clears the search', async () => {
    open({ [peoplePath('sam')]: { rows: [sam, sam2] } });
    await type('sam');
    await userEvent.click(await screen.findByRole('button', { name: 'Select Sam Leeson' }));
    expect(chosen()).toEqual(['Sam Leeson']);
    expect(screen.queryByRole('list', { name: 'People found' })).toBeNull();
    expect((screen.getByRole('searchbox', { name: 'Add another person' }) as HTMLInputElement).value).toBe('');
  });
  it('Enter picks the person when there is exactly one match', async () => {
    open({ [peoplePath('kim')]: { rows: [kim] } });
    await type('kim');
    await screen.findByRole('button', { name: 'Select Kim Tran' });
    expect(screen.getByText(/Press Enter to pick this person/)).toBeTruthy();
    await userEvent.keyboard('{Enter}');
    expect(chosen()).toEqual(['Kim Tran']);
  });
  it('Enter picks nobody when two people match', async () => {
    open({ [peoplePath('sam')]: { rows: [sam, sam2] } });
    await type('sam');
    await screen.findByRole('button', { name: 'Select Sam Lee' });
    await userEvent.keyboard('{Enter}');
    expect(chosen()).toEqual([]);
    expect(screen.queryByText(/Press Enter to pick this person/)).toBeNull();
  });
  it('says what to do when nobody matches', async () => {
    open({ [peoplePath('zed')]: { rows: [] } });
    await type('zed');
    expect(await screen.findByText('No student matches “zed”. Add them as a new walk-in student below.')).toBeTruthy();
    expect(screen.getByRole('button', { name: '+ New walk-in student' })).toBeTruthy();
  });
  it('does not offer someone already chosen a second time', async () => {
    open({ [peoplePath('sam')]: { rows: [sam] } });
    await type('sam');
    await userEvent.click(await screen.findByRole('button', { name: 'Select Sam Lee' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Add another person' }), 'sam');
    expect(await screen.findByText('Everyone matching “sam” is already chosen.')).toBeTruthy();
  });
});
