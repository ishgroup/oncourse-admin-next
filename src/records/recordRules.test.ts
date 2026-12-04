import { describe, expect, it } from 'vitest';
import { addressLine, contactKinds, contactName, invoiceStanding, invoiceTitle, lineTotal, totalOwing } from './recordRules';

describe('a contact', () => {
  it('is named as a person or as a company', () => {
    expect(contactName({ isCompany: false, firstName: 'Sam', lastName: 'Lee' })).toBe('Sam Lee');
    expect(contactName({ isCompany: true, firstName: null, lastName: 'Acme Training' })).toBe('Acme Training');
    expect(contactName({ isCompany: false, firstName: null, lastName: null })).toBe('Unnamed contact');
  });
  it('can be a student and a tutor at once', () => {
    expect(contactKinds({ isCompany: false, student: { studentNumber: 7 }, tutor: {} }).map(kind => kind.label)).toEqual(['Student', 'Tutor']);
  });
  it('has its address written on one line, without the missing parts', () => {
    expect(addressLine({ street: '1 High St', suburb: 'Morwell', state: 'VIC', postcode: '3840' })).toBe('1 High St, Morwell VIC 3840');
    expect(addressLine({ street: null, suburb: 'Morwell', state: null, postcode: null })).toBe('Morwell');
    expect(addressLine({ street: null, suburb: null, state: null, postcode: null })).toBe('');
  });
  it('owes the sum of what its lines owe, to the cent', () => {
    const line = (owing: number | null) => ({ relatedEntityId: 1, type: 'Invoice', description: null, date: null, referenceNumber: null, status: null, owing, amount: null, balance: null });
    expect(totalOwing([line(100.1), line(200.2), line(null), line(-50)])).toBe(250.3);
  });
});

describe('where an invoice stands', () => {
  it('is paid at nothing owing, unpaid with something owing, and overdue past its date', () => {
    expect(invoiceStanding({ type: 'Invoice', amountOwing: 0, overdue: 0 }).label).toBe('Paid');
    expect(invoiceStanding({ type: 'Invoice', amountOwing: 120, overdue: 0 })).toEqual({ label: 'Unpaid', tone: 'attention' });
    expect(invoiceStanding({ type: 'Invoice', amountOwing: 120, overdue: 120 }).label).toBe('Overdue');
  });
  it('does not call a credit unpaid, or a quote anything but a quote', () => {
    expect(invoiceStanding({ type: 'Invoice', amountOwing: -40, overdue: 0 }).label).toBe('Credit owed to the customer');
    expect(invoiceStanding({ type: 'Quote', amountOwing: 500, overdue: 0 }).label).toBe('Quote');
  });
  it('is known by its number', () => {
    expect(invoiceTitle({ type: 'Invoice', invoiceNumber: 104, quoteNumber: null })).toBe('Invoice 104');
    expect(invoiceTitle({ type: 'Quote', invoiceNumber: null, quoteNumber: 12 })).toBe('Quote 12');
  });
  it('uses the service\'s own line total when given, and works it out otherwise', () => {
    expect(lineTotal({ finalPriceToPayIncTax: 132, quantity: 2, priceEachExTax: 1, discountEachExTax: 0, taxEach: 0 })).toBe(132);
    expect(lineTotal({ finalPriceToPayIncTax: null, quantity: 2, priceEachExTax: 100, discountEachExTax: 10, taxEach: 9 })).toBe(198);
  });
});
