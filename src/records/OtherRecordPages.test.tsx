import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { LISTS } from '../lists/definitions';
import { fakeServer, type FakeList } from '../test-server';
import { RECORD_PAGES } from './RecordRoute';

afterEach(() => { vi.unstubAllGlobals(); });

const list = (title: string, attribute: string, rows: [string, string][]): FakeList => ({ columns: [{ title, attribute, visible: true }], rows: rows.map(([id, value]) => ({ id, values: [value] })) });
const contact = {
  id: 7, isCompany: false, firstName: 'Sam', lastName: 'Lee', middleName: null, email: 'sam@example.test', mobilePhone: '0400 000 000', homePhone: null, workPhone: null,
  street: '1 High St', suburb: 'Morwell', state: 'VIC', postcode: '3840', birthDate: '1990-01-01', allowEmail: true, allowSms: false, allowPost: true,
  student: { studentNumber: 1042, disabilityType: 'SECRET-EQUITY' }, tutor: null, tfn: 'SECRET-TFN',
  financialData: [{ relatedEntityId: 3, type: 'Invoice', description: null, date: '2027-02-01', referenceNumber: '104', status: 'Success', owing: 120, amount: 240, balance: 120 }]
};
const invoice = {
  id: 3, type: 'Invoice', contactId: 7, contactName: 'Sam Lee', invoiceNumber: 104, quoteNumber: null, customerReference: null, invoiceDate: '2027-02-01', dateDue: '2027-02-15',
  overdue: 120, total: 240, amountOwing: 120, source: 'office', createdByUser: 'Alex Nguyen',
  invoiceLines: [{ id: 1, title: 'Barista Basics', description: null, quantity: 2, priceEachExTax: 109.09, discountEachExTax: 0, taxEach: 10.91, finalPriceToPayIncTax: 240, courseClassId: 200, courseName: 'Barista Basics', courseCode: 'BAR' }],
  paymentPlans: [{ id: 9, date: '2027-02-05', type: 'Payment in', successful: true, amount: 120, entityName: 'PaymentIn' }]
};
const enrolment = { id: 31, studentContactId: 7, studentName: 'Sam Lee', courseClassId: 200, courseClassName: 'Barista Basics BAR-3', status: 'Active', displayStatus: 'Active', confirmationStatus: 'Sent', source: 'web', fundingSource: null, studyReason: null, attendanceType: null, invoicesCount: 1, outcomesCount: 0, createdOn: '2027-02-01T03:00:00.000Z' };
const course = { id: 9, name: 'Barista Basics', code: 'BAR', status: 'Enabled and visible online', enrolmentType: 'Open enrolment', allowWaitingLists: true, isVET: false, isTraineeship: false, qualNationalCode: null, qualTitle: null, qualLevel: null, fieldOfEducation: null, reportableHours: 9, currentClassesCount: 2, futureClasseCount: 1, selfPacedclassesCount: 0, unscheduledClasseCount: 0, passedClasseCount: 4, cancelledClassesCount: 0, hybridClassesCount: 0, studentWaitingListCount: 3, modules: [] };

const server = () => fakeServer({
  single: { contact: { '7': contact }, invoice: { '3': invoice }, enrolment: { '31': enrolment }, course: { '9': course } },
  records: {
    Enrolment: list('Course', 'courseClass.course.name', [['31', 'Barista Basics']]),
    AbstractInvoice: list('Invoice number', 'invoiceNumber', [['3', '104']]),
    CourseClass: list('Code', 'uniqueCode', [['200', 'BAR-3'], ['201', 'BAR-4']]),
    Outcome: list('Unit', 'module.title', []),
    Message: { columns: [{ title: 'Subject', attribute: 'emailSubject', visible: true }, { title: 'To', attribute: 'contact.fullName', visible: true }], rows: [{ id: '5', values: ['Your class starts soon', 'Sam Lee'], refs: { 'contact.id': '7' } }, { id: '6', values: ['Invoice reminder', 'Kim Tran'], refs: { 'contact.id': '8' } }] }
  }
});
const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);

describe('record pages', () => {
  it('exist for exactly the record types the lists say open here', () => {
    const here = [...new Set(LISTS.filter(item => item.recordHere).map(item => item.entity))].sort();
    expect(Object.keys(RECORD_PAGES).sort()).toEqual(here);
  });

  it('show a student with their details, what they owe, their enrolments and invoices', async () => {
    const calls = server();
    open('/list/students/7');
    expect(await screen.findByRole('heading', { level: 1, name: 'Sam Lee' })).toBeTruthy();
    expect(screen.getByText('Student 1042')).toBeTruthy();
    expect((await screen.findByRole('region', { name: 'Money' })).textContent).toContain('$120.00 owing');
    expect((await screen.findByRole('region', { name: 'Contact details' })).textContent).toContain('1 High St, Morwell VIC 3840');
    const enrolments = await screen.findByRole('region', { name: 'Enrolments' });
    expect((await within(enrolments).findByRole('link', { name: 'Barista Basics' })).getAttribute('href')).toBe('/list/enrolments/31');
    const asked = calls.filter(call => call.url.includes('/a/v1/list?')).map(call => (call.body as { search?: string }).search);
    expect(asked).toEqual(expect.arrayContaining(['student.contact.id == 7', 'contact.id == 7']));
  });

  it('show the messages sent to a contact, each opening its message', async () => {
    server();
    open('/list/contacts/7');
    const messages = await screen.findByRole('region', { name: 'Messages' });
    expect((await within(messages).findByRole('link', { name: 'Your class starts soon' })).getAttribute('href')).toBe('/list/messages/5');
    expect(within(messages).queryByText('Invoice reminder')).toBeNull();
    // The recipient is the person whose page this is, so their name is not repeated in every row.
    expect(within(messages).queryByText('Sam Lee')).toBeNull();
  });

  it('never show a tax file number or equity details, though the service sends them', async () => {
    server();
    const view = open('/list/contacts/7');
    await screen.findByRole('region', { name: 'Invoices' });
    expect(view.container.textContent).not.toContain('SECRET');
  });

  it('show an invoice with where it stands, its lines, and links to the contact and the class', async () => {
    server();
    open('/list/invoices/3');
    expect(await screen.findByText('Invoice 104')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toBe('Overdue');
    expect((await screen.findByRole('region', { name: 'Amount' })).textContent).toContain('$120.00 owing of $240.00');
    const lines = screen.getByRole('region', { name: 'Lines' });
    expect(within(lines).getByRole('link', { name: 'Barista Basics' }).getAttribute('href')).toBe('/list/classes/200');
    expect(within(screen.getByRole('region', { name: 'Who and when' })).getByRole('link', { name: 'Sam Lee' }).getAttribute('href')).toBe('/list/contacts/7');
  });

  it('show an enrolment with links to its student and its class', async () => {
    server();
    open('/list/enrolments/31');
    const who = await screen.findByRole('region', { name: 'Who and what' });
    expect(within(who).getByRole('link', { name: 'Sam Lee' }).getAttribute('href')).toBe('/list/contacts/7');
    expect(within(who).getByRole('link', { name: 'Barista Basics BAR-3' }).getAttribute('href')).toBe('/list/classes/200');
  });

  it('show a course with its classes by stage and the classes themselves', async () => {
    server();
    open('/list/courses/9');
    expect(await screen.findByRole('heading', { level: 1, name: 'Barista Basics' })).toBeTruthy();
    const classes = await screen.findByRole('region', { name: 'Classes' });
    expect(classes.textContent).toContain('Current2');
    expect(classes.textContent).not.toContain('Cancelled');
    const related = await screen.findByRole('region', { name: 'Classes of this course' });
    expect((await within(related).findByRole('link', { name: 'BAR-3' })).getAttribute('href')).toBe('/list/classes/200');
  });

  it('say so when the record does not exist, and send editing to the existing screen', async () => {
    server();
    open('/list/invoices/999');
    expect((await screen.findByRole('alert')).textContent).toContain('There is no invoice with this number.');
    expect(screen.getByRole('link', { name: 'Edit in existing onCourse' }).getAttribute('href')).toBe('/invoice/999');
    expect(screen.getByRole('link', { name: 'Back to Invoices' }).getAttribute('href')).toBe('/list/invoices');
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('send a record of a list that does not exist to All areas', async () => {
    server();
    open('/list/nothingByThisName/1');
    expect(await screen.findByRole('heading', { name: 'All areas' })).toBeTruthy();
  });
});
