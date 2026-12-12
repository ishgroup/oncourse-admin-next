import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { DeskApp } from '../desk/DeskApp';
import { BLANK_PERSON, likelySearch, newPersonBody } from '../people/api';
import { fakeServer } from '../test-server';

afterEach(() => { vi.unstubAllGlobals(); });

const ana = { ...BLANK_PERSON, firstName: 'Ana', lastName: 'Reyes', mobile: '0400 111 222' };
const likelyPath = `/list/plain?entity=Contact&columns=firstName,lastName,email,mobilePhone,suburb&search=${encodeURIComponent(likelySearch(ana))}&pageSize=8`;
type Call = { url: string; method: string; body?: unknown };
const open = (rows: object[] | 'fail' = [], more: object = {}) => {
  const calls = fakeServer({ gets: { ...(rows === 'fail' ? {} : { [likelyPath]: { rows } }), '/preference/payment/type': [] }, ...more });
  render(<MemoryRouter initialEntries={['/desk']}><App /></MemoryRouter>);
  return calls;
};
const adds = (calls: Call[]) => calls.filter(call => call.url === '/a/v1/list/entity/contact' && call.method === 'POST');
const fill = async () => {
  await userEvent.click(await screen.findByRole('button', { name: '+ New walk-in student' }));
  const form = within(screen.getByRole('form', { name: 'Add a new person' }));
  await userEvent.type(form.getByLabelText('First name'), 'Ana');
  await userEvent.type(form.getByLabelText('Last name'), 'Reyes');
  await userEvent.type(form.getByLabelText('Mobile'), '0400 111 222');
  return form;
};

describe('adding someone new at the front desk', () => {
  it('asks for a name, a mobile and an email, and nothing else', async () => {
    open();
    const form = await fill();
    expect(form.getAllByRole('textbox').map(input => input.getAttribute('id')?.split('-').pop())).toEqual(['firstName', 'lastName', 'mobile', 'email']);
  });
  it('needs a mobile or an email, so the college can reach them', async () => {
    const calls = open();
    await userEvent.click(await screen.findByRole('button', { name: '+ New walk-in student' }));
    const form = within(screen.getByRole('form', { name: 'Add a new person' }));
    await userEvent.type(form.getByLabelText('First name'), 'Ana');
    await userEvent.type(form.getByLabelText('Last name'), 'Reyes');
    await userEvent.click(form.getByRole('button', { name: 'Add and choose' }));
    expect(form.getByText('Enter a mobile or an email, so the college can reach them.')).toBeTruthy();
    expect(adds(calls)).toHaveLength(0);
    await userEvent.type(form.getByLabelText('Email'), 'ana@example.test');
    expect(form.queryByText('Enter a mobile or an email, so the college can reach them.')).toBeNull();
  });
  it('adds them in one press when nobody like them is in onCourse, and chooses them for the enrolment', async () => {
    const calls = open();
    const form = await fill();
    await userEvent.click(form.getByRole('button', { name: 'Add and choose' }));
    expect(await screen.findByText('Ana Reyes', { selector: '.quote-chosen strong' })).toBeTruthy();
    expect(adds(calls).map(call => call.body)).toEqual([newPersonBody(ana)]);
    expect(screen.queryByRole('form', { name: 'Add a new person' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Continue to classes' })).toHaveProperty('disabled', false);
  });
  it('shows anyone who may already be them first, and choosing one adds nobody', async () => {
    const calls = open([{ id: '88', values: ['Ana', 'Reyes', 'ana@example.test', '0400 111 222', 'Morwell'] }]);
    const form = await fill();
    await userEvent.click(form.getByRole('button', { name: 'Add and choose' }));
    const likely = within(await form.findByRole('group', { name: 'Already in onCourse?' }));
    expect(likely.getByText('0400 111 222 · ana@example.test · Morwell')).toBeTruthy();
    expect(adds(calls)).toHaveLength(0);
    await userEvent.click(likely.getByRole('button', { name: /^Choose/ }));
    expect(await screen.findByText('Ana Reyes', { selector: '.quote-chosen strong' })).toBeTruthy();
    expect(adds(calls)).toHaveLength(0);
  });
  it('still adds them when it is someone else with the same name', async () => {
    const calls = open([{ id: '88', values: ['Ana', 'Reyes', null, null, 'Sale'] }]);
    const form = await fill();
    await userEvent.click(form.getByRole('button', { name: 'Add and choose' }));
    await userEvent.click(await form.findByRole('button', { name: 'None of these: add Ana Reyes' }));
    expect(await screen.findByText('Ana Reyes', { selector: '.quote-chosen strong' })).toBeTruthy();
    expect(adds(calls)).toHaveLength(1);
  });
  it('says so when it could not check for a duplicate, and adds only on a second press', async () => {
    const calls = open('fail');
    const form = await fill();
    await userEvent.click(form.getByRole('button', { name: 'Add and choose' }));
    expect((await form.findByRole('alert')).textContent).toContain('a duplicate cannot be ruled out');
    expect(adds(calls)).toHaveLength(0);
    await userEvent.click(form.getByRole('button', { name: 'Add Ana Reyes anyway' }));
    await screen.findByText('Ana Reyes', { selector: '.quote-chosen strong' });
    expect(adds(calls)).toHaveLength(1);
  });
  it('says nothing was saved, with the reason, when onCourse refuses', async () => {
    open([], { contactTrouble: 'A contact with this mobile already exists.' });
    const form = await fill();
    await userEvent.click(form.getByRole('button', { name: 'Add and choose' }));
    expect((await form.findByRole('alert')).textContent).toBe('Nothing was saved. A contact with this mobile already exists.');
  });
  it('offers no second try when no answer comes back', async () => {
    const calls = open([], { contactTrouble: 'lost' });
    const form = await fill();
    await userEvent.click(form.getByRole('button', { name: 'Add and choose' }));
    expect((await form.findByRole('alert')).textContent).toContain('it is not known whether Ana Reyes was added');
    expect(form.queryByRole('button', { name: /Add/ })).toBeNull();
    expect(adds(calls)).toHaveLength(1);
  });
  it('will not add a person with no name', async () => {
    const calls = open();
    await userEvent.click(await screen.findByRole('button', { name: '+ New walk-in student' }));
    const form = within(screen.getByRole('form', { name: 'Add a new person' }));
    await userEvent.click(form.getByRole('button', { name: 'Add and choose' }));
    expect(form.getByText('Enter a first name.')).toBeTruthy();
    expect(form.getByText('Enter a last name.')).toBeTruthy();
    expect(adds(calls)).toHaveLength(0);
  });
});

describe('the same form in the front desk app', () => {
  it('sends anyone who needs more than that to the full form in the full client', async () => {
    fakeServer({ gets: { '/preference/payment/type': [] } });
    render(<MemoryRouter><DeskApp /></MemoryRouter>);
    await userEvent.click(await screen.findByRole('button', { name: '+ New walk-in student' }));
    expect(screen.getByRole('link', { name: 'the full form' }).getAttribute('href')).toBe('/next/people/new');
  });
});
