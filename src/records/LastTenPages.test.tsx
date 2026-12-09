import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer, type FakeList } from '../test-server';
import { certificateStanding, certificateTitle, discountAmount, discountWindow, membershipLength, payslipTotal, productStanding, safeWebAddress, submissionStanding } from './recordRules';

afterEach(() => { vi.unstubAllGlobals(); });

const list = (title: string, attribute: string, rows: [string, string][]): FakeList => ({ columns: [{ title, attribute, visible: true }], rows: rows.map(([id, value]) => ({ id, values: [value] })) });
const single = {
  faculty: { '1': { id: 1, name: 'Health and community', code: 'HLT', webDescription: null, shortWebDescription: 'Care, first aid and support work.', isShownOnWeb: true, relatedCourses: [] } },
  discount: { '2': { id: 2, name: 'Early bird', discountType: 'Percent', discountValue: null, discountPercent: 0.1, availableFor: 'Online and office', code: null, validFrom: null, validFromOffset: null, validTo: null, validToOffset: -14, hideOnWeb: false, description: null, addByDefault: true, minEnrolments: 1, discountConcessionTypes: [], discountMemberships: [{ productId: 7, productName: 'Alumni' }], discountCourseClasses: [{ id: 200, name: 'Barista Basics', code: 'BAR-1' }] } },
  articleProduct: { '5': { id: 5, name: 'Barista workbook', code: 'WBBAR', description: 'Printed workbook.', feeExTax: 22.73, totalFee: 25, status: 'Can be purchased in office & online' } },
  membershipProduct: { '7': { id: 7, name: 'Alumni', code: 'MEMALUM', description: null, feeExTax: 45.45, totalFee: 50, status: 'Can be purchased in office', expiryType: 'Days', expiryDays: 365 } },
  assessment: { '3': { id: 3, code: 'PRAC01', name: 'Practical demonstration', active: true, description: 'Make four coffees to order.' } },
  assessmentSubmission: { '4': { id: 4, submittedOn: '2027-02-10T01:00:00.000Z', markedOn: null, tutorName: null, enrolmentId: 31, studentId: 70, studentName: 'Sam Lee', classId: 200, courseClassName: 'Barista Basics BAR-1', assessmentId: 3, assessment: 'Practical demonstration', grade: null } },
  lead: { '6': { id: 6, studentNotes: 'Group booking for ten staff.', studentCount: 10, contactId: 72, contactName: 'Harbour Aged Care', estimatedValue: 2400, nextActionOn: '2027-02-12T00:00:00.000Z', status: 'Open', assignTo: 'Alex Nguyen', relatedSellables: [{ id: 9, name: 'First Aid', code: 'FA', type: 'Course' }] } },
  priorLearning: { '8': { id: 8, title: 'First aid held from another provider', externalReference: 'RPL-17', qualificationId: 5, qualificationNationalCode: 'CHC33021', qualificationLevel: 'Certificate III in', qualificationName: 'Individual Support', notes: null, contactId: 70, contactName: 'Sam Lee', outcomes: [{ id: 41, moduleCode: 'HLTAID011', moduleName: 'Provide First Aid', status: 'Credit transfer' }] } },
  certificate: { '9': { id: 9, studentContactId: 70, studentName: 'Sam Lee', studentDateOfBirth: '1990-04-04', qualificationId: 5, nationalCode: 'CHC33021', title: 'Individual Support', level: 'Certificate III in', isQualification: false, awardedOn: '2027-02-20', issuedOn: null, printedOn: null, revokedOn: null, expiryDate: null, number: 1001, publicNotes: null, privateNotes: 'Posted on request.', outcomes: [{ id: 41, issueDate: '2027-02-18', code: 'HLTAID011', name: 'Provide First Aid', status: 'Competency achieved/pass' }] } },
  payslip: { '10': { id: 10, status: 'New', payType: 'Employee', tutorId: 2, tutorFullName: 'Amelia Ward', publicNotes: null, privateNotes: null, paylines: [{ id: 1, dateFor: '2027-02-05', description: 'Teaching', className: 'BAR-1', quantity: 3, value: 60.1 }, { id: 2, dateFor: '2027-02-06', description: 'Marking', className: null, quantity: null, value: 19.7 }] } }
};
const outcomes: FakeList = { columns: [{ title: 'Student', attribute: 'student', visible: true }, { title: 'Unit', attribute: 'module.nationalCode', visible: true }, { title: 'Status', attribute: 'status', visible: true }], rows: [{ id: '41', values: ['Sam Lee', 'HLTAID011', 'Competency achieved/pass'], refs: { 'certificateOutcomes.certificate.id': '9' } }, { id: '42', values: ['Kim Tran', 'CHCCOM005', 'Not set'], refs: { 'certificateOutcomes.certificate.id': '77' } }] };
const certificates: FakeList = { columns: [{ title: 'Student', attribute: 'student', visible: true }, { title: 'Number', attribute: 'certificateNumber', visible: true }], rows: [{ id: '9', values: ['Sam Lee', '1001'], refs: { 'certificateOutcomes.outcome.id': '41', 'student.contact.id': '70' } }] };
const outcome = { '41': { id: 41, contactId: 70, enrolmentId: null, studentName: 'Sam Lee', moduleId: 6, moduleCode: 'HLTAID011', moduleName: 'Provide First Aid', startDate: '2026-11-02', endDate: '2026-11-02', startDateOverridden: true, endDateOverridden: true, trainingPlanStartDate: null, actualStartDate: '2026-10-01', actualEndDate: '2026-11-30', reportableHours: 18, hoursAttended: 12, deliveryMode: 'Classroom', fundingSource: 'State - specific', vetPurchasingContractID: 'PC-9', status: 'Credit transfer', progression: { futureTimetable: 0, notMarked: 0, absent: 1, attended: 5, notReleased: 0, released: 1, submitted: 2, marked: 3 }, isPriorLearning: true, hasCertificate: true, printed: false } };
const server = () => fakeServer({ single: { ...single, outcome }, records: { Outcome: outcomes, Certificate: certificates, Course: list('Name', 'name', [['9', 'First Aid']]), ProductItem: list('Buyer', 'contact.fullName', []), AssessmentSubmission: list('Student', 'studentName', [['4', 'Sam Lee']]) } });
const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const text = async (name: string) => (await screen.findByRole('region', { name })).textContent;
const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const status = () => screen.getByRole('list', { name: 'Status' }).textContent;
const searches = (calls: { body?: unknown }[]) => calls.map(call => (call.body as { search?: string } | undefined)?.search);

describe('program and marketing records', () => {
  it('show a faculty with its courses', async () => {
    const calls = server();
    open('/list/faculties/1');
    expect(await heading('Health and community')).toBeTruthy();
    expect(status()).toBe('Shown on the website');
    expect(await within(await screen.findByRole('region', { name: 'Courses in this faculty' })).findByRole('link', { name: 'First Aid' })).toBeTruthy();
    expect(searches(calls)).toContain('faculty.id == 1');
  });

  it('show a discount in words: what it takes off, when, and for whom', async () => {
    server();
    open('/list/discounts/2');
    expect(await heading('Early bird')).toBeTruthy();
    expect(await text('What it takes off')).toContain('10% off');
    expect(await text('When and where it applies')).toContain('Until 14 days before the class starts');
    expect(await text('Who can use it')).toContain('Alumni');
    expect(within(screen.getByRole('region', { name: 'Classes it is offered on' })).getByRole('link', { name: 'Barista Basics' }).getAttribute('href')).toBe('/list/classes/200');
  });

  it('show a product and a membership with price and, for a membership, how long it lasts', async () => {
    const calls = server();
    const first = open('/list/products/5');
    expect(await heading('Barista workbook')).toBeTruthy();
    expect(status()).toBe('Sold in the office and online');
    expect(await text('Price')).toContain('$25.00');
    expect(screen.queryByRole('region', { name: 'How long it lasts' })).toBeNull();
    await screen.findByRole('region', { name: 'Sales' });
    first.unmount();
    open('/list/memberships/7');
    expect(await heading('Alumni')).toBeTruthy();
    expect(await text('How long it lasts')).toBe('How long it lasts365 days from purchase');
    await screen.findByRole('region', { name: 'Members' });
    expect(searches(calls)).toEqual(expect.arrayContaining(['product.id == 5', 'product.id == 7']));
  });

  it('show a lead with what was asked for and the next action', async () => {
    server();
    open('/list/leads/6');
    expect(await heading('Harbour Aged Care')).toBeTruthy();
    expect(status()).toBe('Open');
    expect(await text('The enquiry')).toContain('$2,400.00');
    expect(await text('Interested in')).toContain('First Aid');
    expect(await text('What they asked for')).toContain('Group booking for ten staff.');
  });
});

describe('delivery records', () => {
  it('show an assessment task with its submissions', async () => {
    const calls = server();
    open('/list/assessmentTasks/3');
    expect(await heading('Practical demonstration')).toBeTruthy();
    expect(status()).toBe('In use');
    expect((await within(await screen.findByRole('region', { name: 'Submissions' })).findByRole('link', { name: 'Sam Lee' })).getAttribute('href')).toBe('/list/assessmentSubmissions/4');
    expect(searches(calls)).toContain('assessmentClass.assessment.id == 3');
  });

  it('show a submission waiting to be marked, linked to its student, task and class', async () => {
    server();
    open('/list/assessmentSubmissions/4');
    expect(await heading('Sam Lee')).toBeTruthy();
    expect(status()).toBe('Submitted, waiting to be marked');
    const who = within(screen.getByRole('region', { name: 'Who and what' }));
    expect(who.getByRole('link', { name: 'Practical demonstration' }).getAttribute('href')).toBe('/list/assessmentTasks/3');
    expect(who.getByRole('link', { name: 'Barista Basics BAR-1' }).getAttribute('href')).toBe('/list/classes/200');
  });

  it('show prior learning with the units recognised', async () => {
    server();
    open('/list/priorLearnings/8');
    expect(await heading('First aid held from another provider')).toBeTruthy();
    expect(await text('Towards')).toContain('CHC33021 Certificate III in Individual Support');
    expect(within(screen.getByRole('region', { name: 'Units recognised' })).getByRole('link', { name: 'HLTAID011 Provide First Aid' }).getAttribute('href')).toBe('/list/outcomes/41');
  });

  it('show a certificate without the date of birth the service sends with it', async () => {
    server();
    open('/list/certificates/9');
    expect(await heading('Sam Lee')).toBeTruthy();
    expect(screen.getByText('Statement of attainment towards CHC33021 Certificate III in Individual Support')).toBeTruthy();
    expect(status()).toBe('Awarded, not printed yet');
    const units = within(await screen.findByRole('region', { name: 'Units on this certificate' }));
    expect(await units.findByText('Competency achieved/pass')).toBeTruthy();
    // Only this certificate's units, and not the student's name again on every row.
    expect(units.queryByText('CHCCOM005')).toBeNull();
    expect(units.queryByRole('columnheader', { name: 'Student' })).toBeNull();
    expect(document.body.textContent).not.toMatch(/1990|birth/i);
  });

  it('show tutor pay with a total that matches its lines to the cent', async () => {
    server();
    open('/list/tutorPay/10');
    expect(await heading('Amelia Ward')).toBeTruthy();
    expect(status()).toBe('New');
    expect(await text('Total')).toContain('$200.00 across 2 lines');
  });
});

describe('the next layer of outcomes and certificates', () => {
  it('unfolds a unit under its row on a certificate, without leaving the certificate', async () => {
    server();
    open('/list/certificates/9');
    const units = within(await screen.findByRole('region', { name: 'Units on this certificate' }));
    await userEvent.click(await units.findByRole('button', { name: 'Show details' }));
    const peek = within(await units.findByRole('group', { name: 'HLTAID011 Provide First Aid' }));
    expect(peek.getByText('5 attended, 1 absent, 0 to come')).toBeTruthy();
    expect(peek.getByRole('link', { name: 'Open the full outcome in Delivery' }).getAttribute('href')).toBe('/list/outcomes/41');
    expect(screen.getByRole('heading', { level: 1, name: 'Sam Lee' })).toBeTruthy();
  });

  it('lists the student\'s other certificates, not this one again', async () => {
    const calls = server();
    open('/list/certificates/9');
    expect(await within(await screen.findByRole('region', { name: 'Other certificates for this student' })).findByText('No other certificates.')).toBeTruthy();
    expect(searches(calls)).toContain('student.contact.id == 70 and id != 9');
  });

  it('says a certificate has no verification page until it has one, and links only to a web address', async () => {
    server();
    open('/list/certificates/9');
    expect(await text('Checking it is genuine')).toContain('no verification page yet');
    expect(safeWebAddress('https://example.test/verify/abc')).toBe('https://example.test/verify/abc');
    expect(safeWebAddress('javascript:alert(1)')).toBeUndefined();
    expect(safeWebAddress(null)).toBeUndefined();
  });

  it('shows where an outcome\'s dates come from, its assessment progress and the certificates it is on', async () => {
    const calls = server();
    open('/list/outcomes/41');
    expect(await heading('Sam Lee')).toBeTruthy();
    expect(await text('Dates')).toContain('Set by hand');
    expect(await text('Dates')).toContain('The first and last session of the class');
    expect(await text('Assessment so far')).toContain('Submitted, not marked2');
    expect(await text('How it is reported')).toContain('Purchasing contractPC-9');
    expect(await text('Who and what')).toContain('None. This came from prior learning.');
    expect(within(screen.getByRole('region', { name: 'Who and what' })).getByRole('link', { name: 'HLTAID011 Provide First Aid' }).getAttribute('href')).toBe('/list/unitsOfCompetency/6');
    const on = within(await screen.findByRole('region', { name: 'Certificates this is on' }));
    expect((await on.findByRole('link', { name: '1001' })).getAttribute('href')).toBe('/list/certificates/9');
    expect(searches(calls)).toContain('certificateOutcomes.outcome.id == 41');
  });
});

describe('changing an outcome\'s result', () => {
  const sent = (calls: { url: string; method: string; body?: unknown }[]) => calls.filter(call => call.method === 'PUT' && call.url.endsWith('/list/entity/outcome/41'));
  const begin = async (readOnly: string[] = []) => {
    const calls = fakeServer({ readOnly, single: { ...single, outcome: { '41': { ...outcome['41'], somethingThisClientDoesNotRead: 'kept' } } }, records: { Outcome: outcomes, Certificate: certificates } });
    open('/list/outcomes/41');
    await userEvent.click(await screen.findByRole('button', { name: 'Change the result' }));
    return calls;
  };

  it('sends nothing until Save result is pressed, and nothing at all when cancelled', async () => {
    const calls = await begin();
    await userEvent.selectOptions(screen.getByLabelText('New result'), 'Competency achieved/pass (20)');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(sent(calls)).toHaveLength(0);
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toContain('Credit transfer');
  });

  it('cannot save a result that is the same as the one it has', async () => {
    await begin();
    expect((screen.getByRole('button', { name: 'Save result' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('saves only the result, sending back every other field exactly as the server gave it', async () => {
    const calls = await begin();
    await userEvent.selectOptions(screen.getByLabelText('New result'), 'Competency achieved/pass (20)');
    await userEvent.click(screen.getByRole('button', { name: 'Save result' }));
    expect((await screen.findByRole('status')).textContent).toBe('Result saved.');
    const [put] = sent(calls);
    expect(put?.body).toEqual({ ...outcome['41'], somethingThisClientDoesNotRead: 'kept', status: 'Competency achieved/pass (20)' });
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toContain('Competency achieved/pass (20)');
    expect(screen.queryByLabelText('New result')).toBeNull();
  });

  it('warns that a printed certificate does not change', async () => {
    await begin();
    expect(screen.getByText(/does not change a certificate that has already been printed/)).toBeTruthy();
  });

  it('says so, and changes nothing on screen, when the role is not allowed to', async () => {
    const calls = await begin(['Outcome']);
    await userEvent.selectOptions(screen.getByLabelText('New result'), 'Withdrawn (40)');
    await userEvent.click(screen.getByRole('button', { name: 'Save result' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Your role does not allow changing an outcome. Nothing was changed.');
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toContain('Credit transfer');
    expect(sent(calls)).toHaveLength(1);
  });
});

describe('revoking a certificate', () => {
  const sent = (calls: { url: string; method: string; body?: unknown }[]) => calls.filter(call => call.method === 'POST' && call.url.endsWith('/certificate/revoke'));
  const begin = async (readOnly: string[] = []) => {
    const calls = fakeServer({ readOnly, single: { certificate: { '9': { ...single.certificate['9'] } }, outcome }, records: { Outcome: outcomes, Certificate: certificates } });
    open('/list/certificates/9');
    await userEvent.click(await screen.findByRole('button', { name: 'Revoke this certificate' }));
    return calls;
  };

  it('says it cannot be undone and will not go ahead without a reason', async () => {
    const calls = await begin();
    expect(screen.getByText(/Revoking cannot be undone from here/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Revoke certificate' }) as HTMLButtonElement).disabled).toBe(true);
    await userEvent.type(screen.getByLabelText('Reason for revoking'), '   ');
    expect((screen.getByRole('button', { name: 'Revoke certificate' }) as HTMLButtonElement).disabled).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(sent(calls)).toHaveLength(0);
  });

  it('revokes this certificate only, with the reason, then shows it as the server now holds it', async () => {
    const calls = await begin();
    await userEvent.type(screen.getByLabelText('Reason for revoking'), 'Issued in error');
    await userEvent.click(screen.getByRole('button', { name: 'Revoke certificate' }));
    expect((await screen.findByRole('status')).textContent).toBe('Certificate revoked.');
    expect(sent(calls).map(call => call.body)).toEqual([{ ids: [9], revokeReason: 'Issued in error' }]);
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toBe('Revoked');
    expect(await text('Staff notes')).toContain('Issued in error');
    expect(await text('Checking it is genuine')).toContain('no longer confirms it');
    // Once revoked there is nothing left to revoke.
    expect(screen.queryByRole('button', { name: 'Revoke this certificate' })).toBeNull();
  });

  it('says so, and leaves the certificate as it was, when the role is not allowed to', async () => {
    await begin(['Certificate']);
    await userEvent.type(screen.getByLabelText('Reason for revoking'), 'Issued in error');
    await userEvent.click(screen.getByRole('button', { name: 'Revoke certificate' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Your role does not allow revoking a certificate. Nothing was changed.');
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toBe('Awarded, not printed yet');
  });
});

describe('the rules behind them', () => {
  it('describe a discount amount by its type', () => {
    expect(discountAmount({ discountType: 'Percent', discountPercent: 0.125, discountValue: null })).toBe('12.5% off');
    expect(discountAmount({ discountType: 'Dollar', discountPercent: null, discountValue: 20 })).toBe('$20.00 off');
    expect(discountAmount({ discountType: 'Fee override', discountPercent: null, discountValue: 99 })).toBe('Fee set to $99.00');
  });
  it('describe when a discount applies', () => {
    expect(discountWindow({ validFrom: null, validFromOffset: null, validTo: null, validToOffset: null })).toBe('Always');
    expect(discountWindow({ validFrom: '2027-01-01', validFromOffset: null, validTo: null, validToOffset: 0 })).toBe('From 2027-01-01, until the day the class starts');
    expect(discountWindow({ validFrom: null, validFromOffset: -1, validTo: null, validToOffset: 7 })).toBe('From 1 day before the class starts, until 7 days after the class starts');
  });
  it('say where a product is sold and how long a membership lasts', () => {
    expect(productStanding({ status: 'Disabled' }).label).toBe('Disabled');
    expect(membershipLength({ expiryType: 'Never (Lifetime)', expiryDays: null })).toBe('For life');
    expect(membershipLength({ expiryType: '1st January', expiryDays: null })).toBe('Until the next 1st January');
    expect(membershipLength({})).toBeNull();
  });
  it('rank a submission and a certificate by what has happened to them', () => {
    expect(submissionStanding({ submittedOn: 'x', markedOn: 'y' }).label).toBe('Marked');
    expect(submissionStanding({ submittedOn: null, markedOn: null }).label).toBe('Not submitted');
    expect(certificateStanding({ revokedOn: '2027-03-01', printedOn: '2027-02-21', issuedOn: null }).label).toBe('Revoked');
    expect(certificateStanding({ revokedOn: null, printedOn: '2027-02-21', issuedOn: null }).label).toBe('Printed');
    expect(certificateTitle({ isQualification: true, nationalCode: 'CHC33021', level: 'Certificate III in', title: 'Individual Support' })).toBe('CHC33021 Certificate III in Individual Support');
  });
  it('total a payslip without floating-point drift', () => {
    expect(payslipTotal({ paylines: [{ id: 1, dateFor: null, description: null, className: null, quantity: 3, value: 0.1 }] })).toBe(0.3);
  });
});
