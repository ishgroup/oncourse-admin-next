import { describe, expect, it } from 'vitest';
import { CONTACTS, contactKind, courseStatus, enrolmentStatus, INVOICES, invoiceStatus } from './others';

describe('statuses in the design system\'s words', () => {
  it('for a course', () => {
    expect(courseStatus(true, true)).toEqual({ kind: 'ok', text: 'Visible online' });
    expect(courseStatus(true, false)).toEqual({ kind: 'warn', text: 'Enabled' });
    expect(courseStatus(false, true)).toEqual({ kind: 'off', text: 'Disabled' });
  });
  it('for an enrolment, by the server\'s name or its display word', () => {
    expect(enrolmentStatus('SUCCESS').text).toBe('Enrolled');
    expect(enrolmentStatus('Active').text).toBe('Enrolled');
    expect(enrolmentStatus('IN_TRANSACTION').text).toBe('Payment pending');
    expect(enrolmentStatus('FAILED_CARD_DECLINED')).toEqual({ kind: 'bad', text: 'Failed' });
    expect(enrolmentStatus('REFUNDED').kind).toBe('off');
  });
  it('for an invoice', () => {
    expect(invoiceStatus(0, 0).text).toBe('Paid');
    expect(invoiceStatus(120, 120).text).toBe('Overdue');
    expect(invoiceStatus(120, 0).text).toBe('Unpaid');
  });
  it('for a contact', () => {
    expect(contactKind(true, false, false)).toBe('Company');
    expect(contactKind(false, true, true)).toBe('Tutor');
    expect(contactKind(false, false, false)).toBe('Contact');
  });
});

describe('rows', () => {
  it('names a company by its name and a person by both names, with email as the second line', () => {
    expect(CONTACTS.toItem('1', { firstName: null, lastName: 'Acme Training', isCompany: 'true', email: 'office@example.com' }, new Date()).name).toBe('Acme Training');
    const person = CONTACTS.toItem('2', { firstName: 'Sam', lastName: 'Lee', isStudent: 'true', email: 'sam@example.com' }, new Date());
    expect([person.name, person.sub, person.badges[0]?.text]).toEqual(['Sam Lee', 'sam@example.com', 'Student']);
  });
  it('gives an invoice its total, paid and owing without cents, and finds one by number', () => {
    const item = INVOICES.toItem('9', { invoiceNumber: '1009', 'contact.fullName': 'Sam Lee', totalIncTax: '165', amountOwing: '45', overdue: '45' }, new Date());
    expect(item.stats).toEqual([{ value: '$165', label: 'Total' }, { value: '$120', label: 'Paid' }, { value: '$45', label: 'Owing' }]);
    expect(item.badges[0]?.text).toBe('Overdue');
    expect(INVOICES.typed('1009')).toBe('invoiceNumber == 1009');
  });
});
