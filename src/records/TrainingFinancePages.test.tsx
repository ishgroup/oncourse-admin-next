import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer, type FakeList } from '../test-server';
import { accountKind, bankingTotals, outcomeStanding, outcomeTitle } from './recordRules';

afterEach(() => { vi.unstubAllGlobals(); });

const list = (title: string, attribute: string, rows: [string, string][]): FakeList => ({ columns: [{ title, attribute, visible: true }], rows: rows.map(([id, value]) => ({ id, values: [value] })) });
const single = {
  qualification: { '5': { id: 5, type: 'Qualification', nationalCode: 'CHC33021', qualLevel: 'Certificate III', title: 'Certificate III in Individual Support', isOffered: true, fieldOfEducation: '0905', anzsco: '423111', nominalHours: 630 } },
  module: { '6': { id: 6, type: 'Unit of competency', nationalCode: 'HLTAID011', title: 'Provide First Aid', isOffered: false, fieldOfEducation: '0699', nominalHours: 18, creditPoints: null } },
  message: { '7': { id: 7, contactId: 70, sentToContactFullname: 'Sam Lee', subject: 'Your class starts Monday', message: 'See you at 6 pm.', sms: null, postDescription: null, createdOn: '2027-02-01T01:00:00.000Z' } },
  outcome: { '8': { id: 8, contactId: 70, enrolmentId: 31, studentName: 'Sam Lee', moduleCode: null, moduleName: null, startDate: '2027-01-28', endDate: '2027-02-28', reportableHours: 12, deliveryMode: 'Classroom', fundingSource: 'Domestic full fee paying student', status: 'Not set', progression: { futureTimetable: 4, notMarked: 1, absent: 0, attended: 2 }, isPriorLearning: false, hasCertificate: false } },
  paymentOut: { '9': { id: 9, payeeId: 70, payeeName: 'Sam Lee', type: 'Credit card', status: 'Success', amount: 120, datePayed: '2027-02-05', dateBanked: null, createdBy: 'Alex Nguyen', privateNotes: 'Class cancelled', invoices: [{ id: 3, dateDue: null, invoiceNumber: 105, amountOwing: 0, amount: -120 }] } },
  banking: { '10': { id: 10, settlementDate: '2027-02-06', adminSite: 'Main campus', createdBy: 'Alex Nguyen', reconciledStatus: 'No', payments: [
    { id: 1, contactId: 70, contactName: 'Sam Lee', paymentTypeName: 'Payment in', paymentMethodName: 'Cash', amount: 100.1, paymentDate: '2027-02-05', reconciled: true },
    { id: 2, contactId: 71, contactName: 'Kim Tran', paymentTypeName: 'Payment in', paymentMethodName: 'Cheque', amount: 19.9, paymentDate: '2027-02-05', reconciled: false }] } },
  account: { '11': { id: 11, accountCode: '11100', description: 'Deposited funds', isEnabled: true, type: 'asset', isDefaultAccount: true } },
  accountTransaction: { '12': { id: 12, fromAccount: 11, toAccount: null, amount: 55, transactionDate: '2027-02-05' } },
  corporatepass: { '13': { id: 13, contactId: 72, contactFullName: 'Harbour Aged Care', password: 'SECRET-PASS', expiryDate: null, invoiceEmail: 'accounts@example.test', paymentType: 'Invoice', linkedSalables: [{ id: 200, name: 'First Aid', code: 'FA-14', active: true, type: 'Class' }] } },
  voucherProduct: { '14': { id: 14, name: 'Gift voucher $50', code: 'GV50', feeExTax: 50, value: 50, expiryDays: 365, maxCoursesRedemption: null, status: 'Can be purchased in office & online', description: null, soldVouchersCount: 10, courses: [{ id: 9, code: 'BAR', name: 'Barista Basics' }] } },
  sales: { '15': { id: 15, productId: 14, productType: 'Voucher', productName: 'Gift voucher $50', purchasedById: 70, purchasedByName: 'Sam Lee', purchasedOn: '2026-11-26', expiresOn: '2027-11-26', purchasePrice: 50, status: 'Active', valueRemaining: '$50.00', voucherCode: 'SECRET-CODE', payments: [{ id: 1, createdOn: '2026-11-26T01:00:00.000Z', source: 'office', invoiceNo: 104, amount: 50 }] } }
};
const server = () => fakeServer({ single, records: { Course: list('Name', 'name', []), Outcome: list('Student', 'student.contact.fullName', []), AccountTransaction: list('Amount', 'amount', [['12', '55']]), ProductItem: list('Buyer', 'contact.fullName', [['15', 'Sam Lee']]) } });
const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const text = async (name: string) => (await screen.findByRole('region', { name })).textContent;
const heading = (name: string) => screen.findByRole('heading', { level: 1, name });

describe('training records', () => {
  it('show a qualification and a unit with whether the college offers them', async () => {
    const calls = server();
    const first = open('/list/qualifications/5');
    expect(await heading('Certificate III in Individual Support')).toBeTruthy();
    expect(screen.getByText('CHC33021')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toBe('Offered by this college');
    await screen.findByRole('region', { name: 'Courses that lead to it' });
    expect(calls.map(call => (call.body as { search?: string } | undefined)?.search)).toContain('qualification.id == 5');
    first.unmount();
    open('/list/unitsOfCompetency/6');
    expect(await heading('Provide First Aid')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toBe('Not offered by this college');
  });

  it('show an outcome for a whole class without calling it a failure, with its attendance', async () => {
    server();
    open('/list/outcomes/8');
    expect(await heading('Sam Lee')).toBeTruthy();
    expect(screen.getByText('Outcome for the whole class')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toBe('Not marked yet');
    expect(await text('Attendance so far')).toContain('Attended2');
    expect(within(screen.getByRole('region', { name: 'Who and what' })).getByRole('link', { name: 'Open the enrolment' }).getAttribute('href')).toBe('/list/enrolments/31');
  });

  it('show a message with who it went to and what it said', async () => {
    server();
    open('/list/messages/7');
    expect(await heading('Your class starts Monday')).toBeTruthy();
    expect(await text('Email')).toContain('See you at 6 pm.');
    expect(screen.queryByRole('region', { name: 'Text message' })).toBeNull();
  });
});

describe('finance records', () => {
  it('show a payment out with the credit note it paid, as a positive amount', async () => {
    server();
    open('/list/paymentsOut/9');
    expect(await heading('Payment to Sam Lee')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toBe('Paid out');
    const notes = screen.getByRole('region', { name: 'Credit notes paid out' });
    expect(notes.textContent).toContain('$120.00');
    expect(notes.textContent).not.toContain('-$120.00');
    expect(within(notes).getByRole('link', { name: 'Invoice 105' }).getAttribute('href')).toBe('/list/invoices/3');
  });

  it('show a banking deposit with its total and how much has been checked', async () => {
    server();
    open('/list/bankingDeposits/10');
    expect(await heading('Banking deposit')).toBeTruthy();
    expect(await text('Amount')).toContain('$120.00 in 2 payments');
    expect(await text('Amount')).toContain('$100.10 checked against the bank');
    expect(within(screen.getByRole('region', { name: 'Payments in this deposit' })).getByRole('link', { name: 'Kim Tran' }).getAttribute('href')).toBe('/list/contacts/71');
  });

  it('show an account with its transactions, and a transaction with a way to its account', async () => {
    const calls = server();
    const first = open('/list/accounts/11');
    expect(await heading('Deposited funds')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toBe('AssetIn useA default account');
    await screen.findByRole('region', { name: 'Transactions' });
    expect(calls.map(call => (call.body as { search?: string } | undefined)?.search)).toContain('account.id == 11');
    first.unmount();
    open('/list/transactions/12');
    expect(await text('Amount')).toContain('$55.00');
    expect(screen.getAllByRole('link', { name: 'Open the account' }).map(link => link.getAttribute('href'))).toEqual(['/list/accounts/11']);
  });

  it('never show a corporate pass password or a voucher code, though the service sends them', async () => {
    server();
    const pass = open('/list/corporatePass/13');
    expect(await heading('Harbour Aged Care')).toBeTruthy();
    expect(await text('What it can be used for')).toContain('First Aid');
    expect(pass.container.textContent).not.toContain('SECRET');
    pass.unmount();
    const sale = open('/list/sales/15');
    expect(await heading('Gift voucher $50')).toBeTruthy();
    expect(await text('Amount')).toContain('$50.00 remaining');
    expect(sale.container.textContent).not.toContain('SECRET');
  });

  it('show a voucher type with what it is worth, its courses and how many were sold', async () => {
    server();
    open('/list/voucherTypes/14');
    expect(await heading('Gift voucher $50')).toBeTruthy();
    expect(await text('Sold')).toContain('10 sold');
    expect(within(screen.getByRole('region', { name: 'Courses it can be used for' })).getByRole('link', { name: 'Barista Basics' }).getAttribute('href')).toBe('/list/courses/9');
    expect(await within(await screen.findByRole('region', { name: 'Vouchers sold' })).findByRole('link', { name: 'Sam Lee' })).toBeTruthy();
  });
});

describe('rules for training and finance records', () => {
  it('read an outcome status without treating "not set" as a result', () => {
    expect(outcomeStanding({ status: 'Not set' })).toEqual({ label: 'Not marked yet', tone: 'neutral' });
    expect(outcomeStanding({ status: null }).label).toBe('Not marked yet');
    expect(outcomeStanding({ status: 'Competency achieved/pass (20)' }).tone).toBe('success');
    expect(outcomeStanding({ status: 'Competency not achieved/fail (30)' }).tone).toBe('attention');
    expect(outcomeStanding({ status: 'Withdrawn (40)' }).tone).toBe('neutral');
    expect(outcomeTitle({ moduleCode: 'HLTAID011', moduleName: 'Provide First Aid' })).toBe('HLTAID011 Provide First Aid');
  });

  it('total a deposit to the cent and name an account type', () => {
    expect(bankingTotals({ payments: [] })).toEqual({ total: 0, reconciled: 0, count: 0 });
    expect(accountKind('asset')).toBe('Asset');
    expect(accountKind(null)).toBe('Account');
  });
});
