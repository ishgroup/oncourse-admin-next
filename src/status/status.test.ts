import { describe, expect, it } from 'vitest';
import { placesLeft, STATUS_DIFFERENCES, STATUS_TABLE, statusKind } from './status';
import { invoiceStanding } from '../records/recordRules';
import { classStanding } from '../records/classRules';
import { standing } from '../automation/rules';

describe('the design system status table', () => {
  it('gives every word in the table its kind, whatever the letter case', () => {
    for (const [kind, words] of Object.entries(STATUS_TABLE)) for (const word of words) expect(statusKind(word.toUpperCase())).toBe(kind);
    expect(statusKind('3 left')).toBe('warn');
    expect(statusKind('Something else')).toBeUndefined();
  });

  it('is followed by the rules that show these words', () => {
    expect(invoiceStanding({ type: 'Tax invoice', amountOwing: 0, overdue: 0 }).tone).toBe(statusKind('Paid'));
    expect(invoiceStanding({ type: 'Tax invoice', amountOwing: 50, overdue: 0 }).tone).toBe(statusKind('Unpaid'));
    expect(invoiceStanding({ type: 'Tax invoice', amountOwing: 50, overdue: 50 }).tone).toBe(statusKind('Overdue'));
    expect(classStanding({ isCancelled: true, isActive: true, isShownOnWeb: true, endDateTime: null }, new Date())[0]?.tone).toBe(statusKind('Cancelled'));
    expect(standing({ id: 1, name: 'Export', does: null, when: 'Nightly', custom: null, withinHours: undefined, kind: 'schedule', runs: [{ date: new Date().toISOString(), failed: true }] }, new Date()).tone).toBe(statusKind('Failing'));
  });

  it('lists each place this client decides differently, with the reason', () => {
    for (const [word, difference] of Object.entries(STATUS_DIFFERENCES)) {
      expect(statusKind(word)).not.toBe(difference.kind);
      expect(difference.why.length).toBeGreaterThan(40);
    }
  });
});

describe('places left at the desk', () => {
  it('says Full when none are left and warns at three or fewer', () => {
    expect(placesLeft(0)).toEqual({ label: 'Full', kind: 'bad' });
    expect(placesLeft(3)).toEqual({ label: '3 left', kind: 'warn' });
    expect(placesLeft(4)).toEqual({ label: '4 left', kind: 'ok' });
    expect(placesLeft(null)).toBeUndefined();
  });
});
