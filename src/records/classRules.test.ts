import { describe, expect, it } from 'vitest';
import { classCode, classPlaces, classStanding, inOrder, nextSession, sessionHours } from './classRules';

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
