import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { contactFields } from './contactEdit';

afterEach(() => { vi.unstubAllGlobals(); });

const contact = () => ({
  id: 7, isCompany: false, firstName: 'Sam', lastName: 'Lee', middleName: null, email: 'sam@example.test', mobilePhone: '0400 000 000', homePhone: null, workPhone: null,
  street: '1 High St', suburb: 'Morwell', state: 'VIC', postcode: '3840', birthDate: '1990-01-01', allowEmail: true, allowSms: false, allowPost: true,
  student: { studentNumber: 1042, usi: 'KEPT-AS-SENT' }, tutor: null, tfn: 'KEPT-AS-SENT', customFields: { kept: 'yes' }, financialData: []
});
const open = (more: object = {}) => { const calls = fakeServer({ single: { contact: { '7': contact() } }, ...more }); render(<MemoryRouter initialEntries={['/list/contacts/7']}><App /></MemoryRouter>); return calls; };
const details = async () => within((await screen.findByRole('heading', { level: 2, name: 'Contact details' })).closest('section') as HTMLElement);
const puts = (calls: { method: string; url: string; body?: unknown }[]) => calls.filter(call => call.method === 'PUT' && call.url === '/a/v1/list/entity/contact/7');

describe('changing a contact', () => {
  it('saves a new mobile and email, sending everything else back as it came', async () => {
    const calls = open();
    const section = await details();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText(/^Mobile/), { target: { value: '0411 222 333' } });
    fireEvent.change(section.getByLabelText(/^Email/), { target: { value: 'sam.lee@example.test' } });
    expect(section.getByText('Saves Email, Mobile. Nothing else changes.')).toBeTruthy();
    expect(puts(calls)).toHaveLength(0);
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect((await section.findByRole('status')).textContent).toContain('Saved.');
    expect(puts(calls)[0]?.body).toEqual({ ...contact(), mobilePhone: '0411 222 333', email: 'sam.lee@example.test' });
    expect(section.getByText('0411 222 333')).toBeTruthy();
  });

  it('renames the page when the name is changed', async () => {
    open();
    const section = await details();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText(/^Last name/), { target: { value: 'Leigh' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Sam Leigh' })).toBeTruthy();
  });

  it('will not send a contact with no last name or a birth date in the future', async () => {
    const calls = open();
    const section = await details();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText(/^Last name/), { target: { value: ' ' } });
    fireEvent.change(section.getByLabelText(/^Date of birth/), { target: { value: '2999-01-01' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect(section.getByText('Enter last name.')).toBeTruthy();
    expect(section.getByText('A date of birth cannot be in the future.')).toBeTruthy();
    expect(puts(calls)).toHaveLength(0);
  });

  it('shows the reason and keeps the form when onCourse refuses', async () => {
    open({ putTrouble: { contact: 'Please enter an email address in the correct format.' } });
    const section = await details();
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText(/^Email/), { target: { value: 'sam@new.test' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    expect((await section.findByRole('alert')).textContent).toBe('Nothing was saved. Please enter an email address in the correct format.');
  });

  it('changes how a person may be contacted, on its own', async () => {
    const calls = open();
    const section = within((await screen.findByRole('heading', { level: 2, name: 'May be contacted by' })).closest('section') as HTMLElement);
    fireEvent.click(section.getByRole('button', { name: 'Change' }));
    fireEvent.change(section.getByLabelText('SMS'), { target: { value: 'yes' } });
    fireEvent.click(section.getByRole('button', { name: 'Save' }));
    await section.findByRole('status');
    expect(puts(calls)[0]?.body).toEqual({ ...contact(), allowSms: true });
  });

  it('offers no Change to a role that may not change contacts', async () => {
    open({ readOnly: ['Contact'] });
    const section = await details();
    await vi.waitFor(() => expect(section.queryByRole('button', { name: 'Change' })).toBeNull());
    expect(section.getByText('sam@example.test')).toBeTruthy();
  });

  it('asks a company for its name only', () => {
    expect(contactFields(true).map(field => field.label)).toEqual(['Company name', 'Email', 'Mobile', 'Home phone', 'Work phone', 'Street', 'Suburb', 'State', 'Postcode']);
  });
});
