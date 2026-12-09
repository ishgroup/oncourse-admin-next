import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer, type FakeList } from '../test-server';

afterEach(() => { vi.unstubAllGlobals(); });

const record = {
  id: 200, code: '3', courseId: 9, courseCode: 'BAR', courseName: 'Barista Basics',
  startDateTime: '2027-03-01T23:00:00.000Z', endDateTime: '2027-03-22T02:00:00.000Z',
  type: 'With Sessions', deliveryMode: 'Classroom', fundingSource: 'Domestic full fee paying student',
  isActive: true, isCancelled: false, isShownOnWeb: true, isTraineeship: false,
  minimumPlaces: 8, maximumPlaces: 12, budgetedPlaces: 10,
  successAndQueuedEnrolmentsCount: 3, canceledEnrolmentsCount: 1, failedEnrolmentsCount: 0, enrolmentsToProfitLeftCount: 5,
  feeExcludeGST: 120, deposit: null, censusDate: null, nominalHours: null, classroomHours: 9,
  allOutcomesCount: 0, inProgressOutcomesCount: 0, passOutcomesCount: 0, failedOutcomesCount: 0, withdrawnOutcomesCount: 0, otherOutcomesCount: 0
};
const sessions = [
  { id: 2, name: 'Barista Basics', start: '2027-03-08T23:00:00.000Z', end: '2027-03-09T02:00:00.000Z', room: 'Kitchen 2', site: 'Main Campus', tutors: ['R. Example'] },
  { id: 1, name: 'Barista Basics', start: '2027-03-01T23:00:00.000Z', end: '2027-03-02T02:00:00.000Z', room: null, site: null, tutors: [] }
];
const tutors = [{ id: 5, tutorName: 'R. Example', roleName: 'Tutor', confirmedOn: null, isInPublicity: true }];
const costs = [{ id: 7, description: 'Student enrolment fee', flowType: 'Income', repetitionType: 'Per enrolment', perUnitAmountExTax: 120, actualAmount: 360, contactName: null }];
const enrolments: FakeList = {
  columns: [{ title: 'Student', attribute: 'student.contact.fullName', visible: true }, { title: 'Status', attribute: 'displayStatus', visible: true }],
  rows: [{ id: '31', values: ['Sam Lee', 'Active'] }, { id: '32', values: ['Kim Tran', 'Active'] }]
};
const classList: FakeList = {
  columns: [{ title: 'Course', attribute: 'course.name', visible: true }, { title: 'Code', attribute: 'uniqueCode', visible: true }],
  rows: [{ id: '200', values: ['Barista Basics', 'BAR-3'] }, { id: '201', values: ['Barista Basics', 'BAR-4'] }]
};

const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const heldSessions = [
  { id: 11, name: null, start: '2020-03-01T23:00:00.000Z', end: '2020-03-02T02:00:00.000Z', room: null, site: null, tutors: [] },
  { id: 12, name: null, start: '2020-03-08T23:00:00.000Z', end: '2020-03-09T02:00:00.000Z', room: null, site: null, tutors: [] }
];
const attendance = [
  { id: 1, sessionId: 11, contactId: 7, contactName: 'Sam Lee', attendanceType: 'Attended', note: null },
  { id: 2, sessionId: 12, contactId: 7, contactName: 'Sam Lee', attendanceType: 'Absent without reason', note: null },
  { id: 3, sessionId: 11, contactId: 8, contactName: 'Kim Tran', attendanceType: 'Attended', note: null },
  { id: 4, sessionId: 12, contactId: 8, contactName: 'Kim Tran', attendanceType: 'Unmarked', note: null }
];
const assessments = [{ id: 4, assessmentId: 2, assessmentCode: 'A1', assessmentName: 'Espresso practical', releaseDate: null, dueDate: '2027-03-20T00:00:00.000Z', contactIds: [], moduleIds: [], submissions: [{ id: 1, studentName: 'Sam Lee', submittedOn: '2027-03-10', markedOn: null, grade: null }] }];
const plan = [{ moduleId: 3, moduleName: 'SITHFAB025', moduleTitle: 'Prepare and serve espresso coffee', sessionIds: [11, 12], assessmentIds: [4] }];
const server = () => fakeServer({ records: { Enrolment: enrolments, CourseClass: classList }, classes: { '200': { record, sessions, tutors, costs }, '201': { record: { ...record, id: 201 }, sessions: heldSessions, attendance, assessments, plan } } });

describe('a class record', () => {
  it('opens from the full class list, inside this client', async () => {
    server();
    open('/lists/classes');
    await userEvent.click(await screen.findByRole('link', { name: 'BAR-3' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Barista Basics' })).toBeTruthy();
  });

  it('says where you are and how to get back to the list', async () => {
    server();
    open('/list/classes/200');
    const heading = await screen.findByRole('heading', { level: 1, name: 'Barista Basics' });
    const band = heading.closest('.band') as HTMLElement;
    expect(band.getAttribute('data-area')).toBe('programs');
    expect(within(band).getAllByRole('link', { name: 'Classes' })[0]!.getAttribute('href')).toBe('/list/classes');
    expect(screen.getByText('BAR-3')).toBeTruthy();
  });

  it('shows how full the class is and warns when it is below the minimum to run', async () => {
    server();
    open('/list/classes/200');
    const places = await screen.findByRole('region', { name: 'Places' });
    expect(places.textContent).toContain('3 enrolled of 12');
    expect(places.textContent).toContain('5 more needed to reach the minimum of 8');
    expect(within(places).getByRole('img').getAttribute('aria-label')).toBe('3 of 12 places filled, below the minimum to run');
    expect(within(places).getByRole('img').getAttribute('data-band')).toBe('below');
  });

  it('lists the sessions in order, the tutors, the budget lines and the enrolments', async () => {
    const calls = server();
    open('/list/classes/200');
    const sessionRows = within(await screen.findByRole('region', { name: 'Sessions' })).findAllByRole('row');
    expect((await sessionRows)[2]!.textContent).toContain('Kitchen 2, Main Campus');
    expect((await sessionRows)[1]!.textContent).toContain('Not set');
    const tutorSection = await screen.findByRole('region', { name: 'Tutors' });
    expect(tutorSection.textContent).toContain('R. Example');
    expect(tutorSection.textContent).toContain('Not confirmed');
    expect((await screen.findByRole('region', { name: 'Budget lines' })).textContent).toContain('$120.00');
    const enrolled = await screen.findByRole('region', { name: 'Enrolments' });
    expect(await within(enrolled).findByRole('link', { name: 'Sam Lee' })).toBeTruthy();
    const asked = calls.find(call => call.url.includes('entity=Enrolment'))?.body as { search?: string };
    expect(asked.search).toBe('courseClass.id == 200');
  });

  it('summarises attendance for sessions already held and flags rolls still to mark', async () => {
    server();
    open('/list/classes/201');
    const section = await screen.findByRole('region', { name: 'Attendance' });
    expect((await within(section).findByText('67% attendance')).textContent).toBeTruthy();
    expect(section.textContent).toContain('1 mark still to enter for sessions already held');
    const sam = within(section).getByRole('link', { name: 'Sam Lee' });
    expect(sam.getAttribute('href')).toBe('/list/contacts/7');
    expect(sam.closest('tr')!.textContent).toContain('50%');
  });

  it('says plainly when no sessions have been held yet, instead of showing empty rolls', async () => {
    server();
    open('/list/classes/200');
    expect(await within(await screen.findByRole('region', { name: 'Attendance' })).findByText('No sessions have been held yet.')).toBeTruthy();
  });

  it('shows assessments with marking still to do, and the training plan', async () => {
    server();
    open('/list/classes/201');
    const tasks = await screen.findByRole('region', { name: 'Assessments' });
    expect((await within(tasks).findByText('Espresso practical')).closest('li')!.textContent).toContain('1 to mark');
    expect(tasks.textContent).toContain('0 marked of 1 submitted');
    const training = await screen.findByRole('region', { name: 'Training plan' });
    expect((await within(training).findByText('SITHFAB025')).closest('li')!.textContent).toContain('2 sessions, 1 assessment');
  });

  it('sends editing to the existing screen: this page changes nothing', async () => {
    const calls = server();
    open('/list/classes/200');
    expect((await screen.findByRole('link', { name: 'Edit in existing onCourse' })).getAttribute('href')).toBe('/class/200');
    await screen.findByRole('region', { name: 'Budget lines' });
    expect(calls.filter(call => call.url.includes('/entity/courseClass')).every(call => call.method === 'GET')).toBe(true);
  });

  it('says so when there is no such class, and does not ask for its parts', async () => {
    const calls = server();
    open('/list/classes/999');
    expect((await screen.findByRole('alert')).textContent).toContain('There is no class with this number.');
    expect(calls.some(call => /courseClass\/(timetable|tutor|budget)\//.test(call.url))).toBe(false);
  });

  it('does not treat anything but a number as a class', async () => {
    const calls = server();
    open('/list/classes/200%20or%201');
    expect(await screen.findByRole('heading', { name: 'All areas' })).toBeTruthy();
    expect(calls.some(call => call.url.includes('/entity/courseClass/'))).toBe(false);
  });
});
