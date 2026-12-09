import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/http';
import { fakeServer } from '../test-server';
import { EditFields, formProblems, fromText, type EditField } from './EditFields';
import { changesFrom, failureStep, Moved, saveWhole, wholePath, wholeWith, type Whole } from './save';

afterEach(() => { vi.unstubAllGlobals(); });

const held = () => ({ id: 86, firstName: 'Rosa', lastName: 'Example', email: 'rosa@example.test', allowSms: false, hidden: { kept: [1, 2] } });
const FIELDS: EditField[] = [
  { key: 'firstName', label: 'First name' },
  { key: 'email', label: 'Email', kind: 'email', optional: true, problem: value => value && !value.includes('@') ? 'This does not look like an email address.' : undefined },
  { key: 'allowSms', label: 'SMS', kind: 'yesno' }
];

describe('save rules', () => {
  it('sends the record as read with only the changed fields set', () => {
    const fresh = { ...held(), lastName: 'Changed elsewhere' };
    expect(wholeWith(fresh, held(), { email: 'new@example.test' })).toEqual({ ...fresh, email: 'new@example.test' });
  });
  it('stops when a field being changed no longer holds what was shown', () => {
    expect(() => wholeWith({ ...held(), email: 'other@example.test' }, held(), { email: 'new@example.test' })).toThrow(Moved);
  });
  it('finds only what changed, treating empty and missing alike', () => {
    expect(changesFrom({ a: 'x', b: null, c: 1 }, { a: 'x', b: null, c: 2 })).toEqual({ c: 2 });
    expect(changesFrom({ a: undefined }, { a: null })).toEqual({});
  });
  it('tells refused, moved and unknown apart', () => {
    expect(failureStep(new ApiError('rejected', 400, 'x', 'Last name is required.'), 'changing contacts')).toEqual({ at: 'refused', reason: 'Last name is required.' });
    expect(failureStep(new ApiError('forbidden', 403, 'x'), 'changing contacts')).toEqual({ at: 'refused', reason: 'Your role does not include changing contacts.' });
    expect(failureStep(new Moved(['email']), 'x')).toEqual({ at: 'moved', fields: ['email'] });
    expect(failureStep(new ApiError('unavailable', undefined, 'x'), 'x')).toEqual({ at: 'unknown' });
    expect(failureStep(new ApiError('unavailable', 502, 'x'), 'x')).toEqual({ at: 'unknown' });
  });
  it('turns the form text back into the record own types and checks it', () => {
    expect(fromText(FIELDS[1]!, '  ')).toBeNull();
    expect(fromText(FIELDS[2]!, 'yes')).toBe(true);
    expect(fromText({ key: 'n', label: 'N', kind: 'number' }, ' 12 ')).toBe(12);
    expect(formProblems(FIELDS, { firstName: '', email: 'nope', allowSms: 'no' })).toEqual({ firstName: 'Enter first name.', email: 'This does not look like an email address.' });
  });
});

describe('saving a whole record', () => {
  it('reads afresh, then sends everything back with the change', async () => {
    const calls = fakeServer({ single: { contact: { '86': held() } } });
    const now = await saveWhole(wholePath('contact', 86), held(), { email: 'new@example.test' });
    expect(now).toEqual({ ...held(), email: 'new@example.test' });
    expect(calls.map(call => call.method)).toEqual(['GET', 'PUT']);
    expect(calls[1]?.body).toEqual({ ...held(), email: 'new@example.test' });
  });
  it('sends nothing when the record cannot be read first', async () => {
    const calls = fakeServer({});
    await expect(saveWhole(wholePath('contact', 86), held(), { email: 'a@b.test' })).rejects.toThrow('Not sent');
    expect(calls.filter(call => call.method === 'PUT')).toEqual([]);
  });
});

const Harness = ({ may = true }: { may?: boolean }) => {
  const [record, setRecord] = useState<Whole>(held());
  return (
    <EditFields title="Contact details" what="the contact details" role="changing contacts" record={record} fields={FIELDS} may={may}
      save={(shown, changes) => saveWhole(wholePath('contact', 86), shown, changes)} onSaved={setRecord}>
      <p>Email now: {String(record.email)}</p>
    </EditFields>
  );
};
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
const puts = (calls: { method: string }[]) => calls.filter(call => call.method === 'PUT');

describe('a section that can be changed', () => {
  it('saves only on Save, says so, and shows the new value', async () => {
    const calls = fakeServer({ single: { contact: { '86': held() } } });
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Change' }));
    expect(screen.getByText('Nothing has changed yet.')).toBeTruthy();
    change('Email', 'new@example.test');
    expect(screen.getByText('Saves Email. Nothing else changes.')).toBeTruthy();
    expect(puts(calls)).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findByRole('status')).textContent).toContain('Saved.');
    expect(screen.getByText('Email now: new@example.test')).toBeTruthy();
    expect(puts(calls)).toHaveLength(1);
  });
  it('sends nothing while a field has a problem, and names it at the field', () => {
    const calls = fakeServer({ single: { contact: { '86': held() } } });
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Change' }));
    change('Email', 'nope');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByLabelText(/^Email/).getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('This does not look like an email address.')).toBeTruthy();
    expect(calls).toEqual([]);
  });
  it('says nothing was saved, with the reason, when onCourse refuses', async () => {
    fakeServer({ single: { contact: { '86': held() } }, putTrouble: { contact: 'Email address is already used.' } });
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Change' }));
    change('Email', 'new@example.test');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Nothing was saved. Email address is already used.');
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
  });
  it('says the outcome is unknown when no answer comes, and offers no second try', async () => {
    const calls = fakeServer({ single: { contact: { '86': held() } }, putTrouble: { contact: 'saved-then-lost' } });
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Change' }));
    change('Email', 'new@example.test');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findByRole('alert')).textContent).toContain('it is not known whether the contact details were saved');
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Change' })).toBeNull();
    expect(puts(calls)).toHaveLength(1);
  });
  it('stops when someone else changed the same field meanwhile', async () => {
    const calls = fakeServer({ single: { contact: { '86': { ...held(), email: 'other@example.test' } } } });
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Change' }));
    change('Email', 'new@example.test');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Someone else changed Email'));
    expect(puts(calls)).toHaveLength(0);
  });
  it('only shows, with no Change, when the role may not save', () => {
    fakeServer({});
    render(<Harness may={false} />);
    expect(screen.queryByRole('button', { name: 'Change' })).toBeNull();
    expect(screen.getByText('Email now: rosa@example.test')).toBeTruthy();
  });
});
