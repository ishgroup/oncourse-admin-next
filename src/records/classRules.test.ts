import { describe, expect, it } from 'vitest';
import { assessmentProgress, attendanceRows, attendanceTotals, classCode, classFill, classPlaces, classStanding, inOrder, nextSession, sessionHours } from './classRules';

const now = new Date('2027-02-15T00:00:00Z');
const base = { isCancelled: false, isActive: true, isShownOnWeb: true, endDateTime: '2027-06-01T06:00:00Z' };
const places = (enrolled: number, maximum: number | null, minimum: number | null, isCancelled = false) =>
  classPlaces({ successAndQueuedEnrolmentsCount: enrolled, maximumPlaces: maximum, minimumPlaces: minimum, isCancelled });

describe('the code a class is known by', () => {
  it('joins the course code and the class code', () => {
    expect(classCode({ courseCode: 'BSB40120', code: '3' })).toBe('BSB40120-3');
  });
});

describe('where a class stands', () => {
  it('says only Cancelled for a cancelled class', () => {
    expect(classStanding({ ...base, isCancelled: true, isShownOnWeb: true }, now)).toEqual([{ label: 'Cancelled', tone: 'attention' }]);
  });
  it('says when a class is on the website', () => {
    expect(classStanding(base, now).map(item => item.label)).toEqual(['Shown on the website']);
  });
  it('says when a class has finished, is closed to enrolment, or is off the website', () => {
    const labels = classStanding({ ...base, isActive: false, isShownOnWeb: false, endDateTime: '2027-01-01T00:00:00Z' }, now).map(item => item.label);
    expect(labels).toEqual(['Finished', 'Enrolments closed', 'Not on the website']);
  });
});

describe('how full a class is', () => {
  it('counts the places left', () => {
    expect(places(7, 15, 5)).toMatchObject({ enrolled: 7, left: 8, percent: 47, note: undefined });
  });
  it('warns when enrolments are below the minimum to run', () => {
    expect(places(3, 12, 8).note).toEqual({ text: '5 more needed to reach the minimum of 8', tone: 'attention' });
  });
  it('says Full at the maximum, and never shows fewer than zero places left', () => {
    expect(places(10, 10, 5)).toMatchObject({ left: 0, percent: 100, note: { text: 'Full', tone: 'success' } });
    expect(places(12, 10, 5)).toMatchObject({ left: 0, percent: 100, note: { text: 'Over the maximum by 2', tone: 'attention' } });
  });
  it('makes no claim about places for a class with no maximum, or a cancelled class', () => {
    expect(places(4, null, null)).toMatchObject({ left: null, percent: 0, note: undefined });
    expect(places(0, 12, 8, true).note).toBeUndefined();
  });
});

describe('sessions', () => {
  const sessions = [
    { id: 2, name: null, start: '2027-02-22T23:00:00Z', end: '2027-02-23T05:00:00Z', room: null, site: null, tutors: [] },
    { id: 1, name: null, start: '2027-02-08T23:00:00Z', end: '2027-02-09T01:30:00Z', room: null, site: null, tutors: [] }
  ];
  it('are put in the order they happen', () => {
    expect(inOrder(sessions).map(session => session.id)).toEqual([1, 2]);
  });
  it('have their length worked out in hours', () => {
    expect(sessionHours(sessions[0]!)).toBe(6);
    expect(sessionHours(sessions[1]!)).toBe(2.5);
    expect(sessionHours({ start: '2027-02-09T05:00:00Z', end: '2027-02-09T01:00:00Z' })).toBe(0);
  });
  it('know which one is next', () => {
    expect(nextSession(sessions, now)?.id).toBe(2);
    expect(nextSession(sessions, new Date('2028-01-01T00:00:00Z'))).toBeUndefined();
  });
});

describe('attendance', () => {
  const session = (id: number, start: string) => ({ id, name: null, start, end: start, room: null, site: null, tutors: [] });
  const sessions = [session(1, '2027-02-01T23:00:00Z'), session(2, '2027-02-08T23:00:00Z'), session(3, '2027-02-22T23:00:00Z')];
  const mark = (contactId: number, name: string, sessionId: number, attendanceType: string) => ({ id: contactId * 10 + sessionId, sessionId, contactId, contactName: name, attendanceType, note: null });
  const marks = [
    mark(1, 'Sam Lee', 1, 'Attended'), mark(1, 'Sam Lee', 2, 'Absent without reason'), mark(1, 'Sam Lee', 3, 'Unmarked'),
    mark(2, 'Kim Tran', 1, 'Partial'), mark(2, 'Kim Tran', 2, 'Unmarked'), mark(2, 'Kim Tran', 3, 'Unmarked'),
    mark(3, 'Ana Diaz', 1, 'Unmarked'), mark(3, 'Ana Diaz', 2, 'Unmarked')
  ];

  it('counts only sessions already held: one still to come is neither absent nor unmarked', () => {
    const sam = attendanceRows(marks, sessions, now).find(row => row.name === 'Sam Lee');
    expect(sam).toMatchObject({ attended: 1, absentWithoutReason: 1, unmarked: 0, rate: 50 });
  });
  it('counts a part attendance as coming', () => {
    expect(attendanceRows(marks, sessions, now).find(row => row.name === 'Kim Tran')).toMatchObject({ partial: 1, unmarked: 1, rate: 100 });
  });
  it('gives no rate to a student with nothing marked, instead of zero', () => {
    expect(attendanceRows(marks, sessions, now).find(row => row.name === 'Ana Diaz')).toMatchObject({ unmarked: 2, rate: null });
  });
  it('lists students by name', () => {
    expect(attendanceRows(marks, sessions, now).map(row => row.name)).toEqual(['Ana Diaz', 'Kim Tran', 'Sam Lee']);
  });
  it('totals the class: the rate is of marked sessions, and unmarked ones are work still to do', () => {
    expect(attendanceTotals(attendanceRows(marks, sessions, now), sessions, now)).toEqual({ sessionsHeld: 2, rate: 67, unmarked: 3 });
    expect(attendanceTotals([], sessions, now)).toEqual({ sessionsHeld: 2, rate: null, unmarked: 0 });
  });
});

describe('an assessment in a class', () => {
  const submission = (submittedOn: string | null, markedOn: string | null) => ({ id: 1, studentName: null, submittedOn, markedOn, grade: null });
  it('counts what is submitted, marked, and waiting for a mark', () => {
    const progress = assessmentProgress({ dueDate: '2027-03-01T00:00:00Z', submissions: [submission('2027-02-10', '2027-02-12'), submission('2027-02-11', null), submission(null, null)] }, now);
    expect(progress).toEqual({ submitted: 2, marked: 1, toMark: 1, overdue: false });
  });
  it('knows when the due date has passed', () => {
    expect(assessmentProgress({ dueDate: '2027-02-01T00:00:00Z', submissions: [] }, now).overdue).toBe(true);
    expect(assessmentProgress({ dueDate: null, submissions: [] }, now).overdue).toBe(false);
  });
});

describe('classFill', () => {
  const band = (enrolled: number, maximum: number | null, minimum: number | null) => classFill({ enrolled, maximum, minimum })?.band;

  it('reads a class of 12 with a minimum of 5 the way colleges do', () => {
    expect([0, 1, 2, 3, 4].map(n => band(n, 12, 5))).toEqual(Array(5).fill('below'));
    expect([5, 6, 7].map(n => band(n, 12, 5))).toEqual(['low', 'low', 'low']);
    expect([8, 9, 10].map(n => band(n, 12, 5))).toEqual(['good', 'good', 'good']);
    expect([11, 12].map(n => band(n, 12, 5))).toEqual(['strong', 'strong']);
  });

  it('with no minimum, a third full or less is red', () => {
    expect(band(4, 12, null)).toBe('below');
    expect(band(5, 12, null)).toBe('low');
  });

  it('below the minimum is red however full the class looks', () => {
    expect(band(9, 12, 10)).toBe('below');
  });

  it('draws squares up to 20 places and a bar above', () => {
    expect(classFill({ enrolled: 3, maximum: 20, minimum: null })?.squares).toBe(true);
    expect(classFill({ enrolled: 3, maximum: 21, minimum: null })?.squares).toBe(false);
  });

  it('never draws more filled places than there are, and says full when full', () => {
    const over = classFill({ enrolled: 14, maximum: 12, minimum: 5 });
    expect(over?.filled).toBe(12);
    expect(over?.words).toBe('full');
  });

  it('shows nothing with no maximum or for a cancelled class', () => {
    expect(classFill({ enrolled: 3, maximum: null, minimum: null })).toBeUndefined();
    expect(classFill({ enrolled: 3, maximum: 12, minimum: 5, cancelled: true })).toBeUndefined();
  });
});
