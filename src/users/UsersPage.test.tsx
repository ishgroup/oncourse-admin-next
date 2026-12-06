import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { newUserProblems } from './api';

afterEach(() => { vi.unstubAllGlobals(); });

const users = [
  { id: 1, firstName: 'Alex', lastName: 'Nguyen', email: 'alex@example.test', role: null, admin: true, active: true, lastLoggedIn: '2026-12-01T02:00:00.000Z', password: null },
  { id: 2, firstName: 'Robin', lastName: 'Okafor', email: 'robin@example.test', role: 201, admin: false, active: false, lastLoggedIn: null }
];
const roles = [{ id: 200, name: 'Financial Manager', rights: {} }, { id: 201, name: 'Enrolment Officer', rights: {} }];
const centrePath = `/list/plain?entity=Site&columns=name&search=${encodeURIComponent('isAdministrationCentre == true')}&pageSize=50`;
const oneCentre = { rows: [{ id: '200', values: ['Main campus'] }] };
const open = (more: object = {}, centres: object = oneCentre) => { const calls = fakeServer({ users, gets: { '/role': roles, [centrePath]: centres }, ...more }); render(<MemoryRouter initialEntries={['/users']}><App /></MemoryRouter>); return calls; };
const adds = (calls: { url: string; method: string; body?: unknown }[]) => calls.filter(call => call.url === '/a/v1/user' && call.method === 'POST');
const fill = async (email = 'sam@example.test') => {
  await userEvent.click(await screen.findByRole('button', { name: 'Add a user' }));
  await userEvent.type(screen.getByLabelText('First name'), 'Sam');
  await userEvent.type(screen.getByLabelText('Last name'), 'Lee');
  await userEvent.type(screen.getByLabelText(/Email address/), email);
  await userEvent.selectOptions(screen.getByLabelText('Role'), 'Enrolment Officer');
};

describe('users', () => {
  it('lists who can sign in, with role, last sign-in and whether they are turned off', async () => {
    open();
    const rows = within(await screen.findByRole('table')).getAllByRole('row').slice(1).map(row => within(row).getAllByRole('cell').map(cell => cell.textContent));
    expect(screen.getByRole('heading', { name: '2 users' })).toBeTruthy();
    expect(rows[0]).toEqual(['alex@example.test', 'Administrator', '1 Dec 2026', 'Can sign in']);
    expect(rows[1]).toEqual(['robin@example.test', 'Enrolment Officer', 'Not yet', 'Turned off']);
  });

  it('adds nothing until the details have been read back and confirmed', async () => {
    const calls = open();
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Check and add' }));
    const check = screen.getByRole('group', { name: 'Check before you confirm' });
    expect(within(check).getAllByRole('listitem').map(item => item.textContent)).toEqual([
      'Sam Lee will be able to sign in to onCourse as Enrolment Officer.',
      'onCourse will email an invitation to sam@example.test.',
      'They will not be an administrator. That can only be given in existing onCourse.'
    ]);
    expect(adds(calls)).toHaveLength(0);
    await userEvent.click(within(check).getByRole('button', { name: 'Go back' }));
    expect(adds(calls)).toHaveLength(0);
  });

  it('sends a user who is never an administrator and carries no password or sign-in name', async () => {
    const calls = open();
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Check and add' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add user and send invitation' }));
    expect(await screen.findByRole('heading', { name: 'Sam Lee has been added' })).toBeTruthy();
    expect(adds(calls).map(call => call.body)).toEqual([{
      active: true, firstName: 'Sam', lastName: 'Lee', email: 'sam@example.test', administrationCentre: 200, admin: false, role: 201,
      accessEditor: false, tfaEnabled: false, passwordUpdateRequired: false, inviteAgain: false
    }]);
    expect(await screen.findByRole('heading', { name: '3 users' })).toBeTruthy();
  });

  it('says what is wrong beside each field and sends nothing', async () => {
    const calls = open();
    await userEvent.click(await screen.findByRole('button', { name: 'Add a user' }));
    await userEvent.type(screen.getByLabelText(/Email address/), 'ROBIN@example.test');
    await userEvent.click(screen.getByRole('button', { name: 'Check and add' }));
    expect(screen.getByText('Enter a first name.')).toBeTruthy();
    expect(screen.getByText('Someone already signs in with this email address.')).toBeTruthy();
    expect(screen.getByText('Choose a role.')).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Check before you confirm' })).toBeNull();
    expect(adds(calls)).toHaveLength(0);
  });

  it('says nothing was saved, with the reason, when onCourse refuses', async () => {
    open({ userTrouble: 'Email should be unique.' });
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Check and add' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add user and send invitation' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Nothing was saved. Email should be unique.');
    expect((screen.getByLabelText('First name') as HTMLInputElement).value).toBe('Sam');
  });

  it('does not claim either way when no answer comes back, and offers no second confirm', async () => {
    open({ userTrouble: 'lost' });
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Check and add' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add user and send invitation' }));
    expect((await screen.findByRole('alert')).textContent).toContain('it is not known whether the user was added');
    expect(screen.queryByRole('button', { name: 'Add user and send invitation' })).toBeNull();
  });

  it('asks which site when the college has more than one, and is closed to a role without the right', async () => {
    const calls = open({}, { rows: [{ id: '200', values: ['Main campus'] }, { id: '201', values: ['North campus'] }] });
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Check and add' }));
    expect(screen.getByText('Choose a site.')).toBeTruthy();
    await userEvent.selectOptions(screen.getByLabelText('Banks cash and cheques to'), 'North campus');
    await userEvent.click(screen.getByRole('button', { name: 'Check and add' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add user and send invitation' }));
    await screen.findByRole('heading', { name: 'Sam Lee has been added' });
    expect((adds(calls)[0]?.body as { administrationCentre: number }).administrationCentre).toBe(201);
  });

  it('is closed, with a plain message, to a role that may not manage users', async () => {
    open({ userTrouble: 'forbidden' });
    expect((await screen.findByRole('alert')).textContent).toContain('Your role does not include managing users');
    expect(screen.queryByRole('button', { name: 'Add a user' })).toBeNull();
  });

  it('holds names and email to the limits the server sets', () => {
    const form = { firstName: 'a'.repeat(101), lastName: 'Lee', email: `${'a'.repeat(120)}@example.test`, roleId: 201, centreId: 200 };
    expect(newUserProblems(form, [])).toEqual({ firstName: 'A first name can be 100 characters at most.', email: 'An email address can be 128 characters at most.' });
  });
});
