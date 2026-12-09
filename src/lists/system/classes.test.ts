import { describe, expect, it } from 'vitest';
import { CLASSES, classProblem, classStatus, tutorsOf } from './classes';
import { question, quote } from './spec';

const now = new Date('2026-12-09T01:00:00Z');

describe('a class in the list', () => {
  it('says where the class is in its life', () => {
    expect(classStatus(true, '2026-12-01T00:00:00Z', '2027-01-01T00:00:00Z', now)).toEqual({ kind: 'off', text: 'Cancelled' });
    expect(classStatus(false, '2026-11-01T00:00:00Z', '2026-12-01T00:00:00Z', now)).toEqual({ kind: 'off', text: 'Completed' });
    expect(classStatus(false, '2027-02-01T00:00:00Z', '2027-03-01T00:00:00Z', now)).toEqual({ kind: 'info', text: 'Upcoming' });
    expect(classStatus(false, '2026-12-01T00:00:00Z', '2027-01-01T00:00:00Z', now)).toEqual({ kind: 'ok', text: 'In progress' });
  });

  it('adds one problem, no tutor before below minimum, and none once a class is over', () => {
    expect(classProblem(true, '', 2, 6)).toEqual({ kind: 'bad', text: 'No tutor' });
    expect(classProblem(true, 'Rosa Example', 2, 6)).toEqual({ kind: 'warn', text: 'Below minimum' });
    expect(classProblem(true, 'Rosa Example', 6, 6)).toBeUndefined();
    expect(classProblem(false, '', 0, 6)).toBeUndefined();
  });

  it('reads the server\'s "not set" as no tutor', () => {
    expect(tutorsOf('not set')).toBe('');
    expect(tutorsOf(' Rosa Example ')).toBe('Rosa Example');
    expect(classProblem(true, tutorsOf('not set'), 9, 6)).toEqual({ kind: 'bad', text: 'No tutor' });
  });

  it('becomes a row with its code over its name, its status, and its capacity', () => {
    const item = CLASSES.toItem('200', { 'course.name': 'Barista Basics', uniqueCode: 'BAR-3', startDateTime: '2027-02-08T07:00:00Z', endDateTime: '2027-02-22T10:00:00Z', 'room.site.name': 'Riverbend', tutorsAbridged: '', validEnrolmentCount: '9', maximumPlaces: '12', minimumPlaces: '6', feeIncGst: '120', isCancelled: 'false', isShownOnWeb: 'true' }, now);
    expect(item.code).toBe('BAR-3');
    expect(item.badges.map(badge => badge.text)).toEqual(['Upcoming', 'No tutor']);
    expect(item.progress).toEqual({ value: 9, max: 12 });
    expect(item.stats?.[2]).toEqual({ value: '$120', label: 'Fee' });
    expect(item.facts.find(fact => fact.label === 'On the website')?.value).toBe('Shown');
  });
});

describe('the question a list asks', () => {
  it('joins the quick filter and what was typed, and quotes the typed text', () => {
    expect(question(undefined, undefined)).toBeUndefined();
    expect(question('isCancelled is false', undefined)).toBe('isCancelled is false');
    expect(question('a', 'b')).toBe('(a) and (b)');
    expect(quote('say "hi"')).toBe('"say \\"hi\\""');
    expect(CLASSES.typed('first aid')).toBe('(course.name ~ "first aid" or course.code ~ "first aid" or code ~ "first aid")');
  });
});
