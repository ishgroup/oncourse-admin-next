import { describe, expect, it } from 'vitest';
import { dateLine, figures, greeting, needRow, versusLastWeek } from './dashboardRules';

describe('the dashboard', () => {
  it('greets by the time of day', () => {
    expect(greeting(8)).toBe('Good morning');
    expect(greeting(13)).toBe('Good afternoon');
    expect(greeting(19)).toBe('Good evening');
  });

  it('compares this week with the one before', () => {
    expect(versusLastWeek(35, 22)).toBe('+13 vs previous week');
    expect(versusLastWeek(10, 14)).toBe('4 fewer than previous week');
    expect(versusLastWeek(5, 5)).toBe('Same as previous week');
    expect(versusLastWeek(5, undefined)).toBeUndefined();
  });

  it('asks for counts the server can answer, with the week before for comparison', () => {
    const [enrolments, invoices] = figures(new Date(2026, 11, 9));
    expect(enrolments?.filter).toBe('createdOn >= 2026-12-02');
    expect(enrolments?.compare).toBe('createdOn >= 2026-11-25 and createdOn < 2026-12-02');
    expect(invoices?.filter).toBe('invoiceDate >= 2026-12-01 and type == 1');
  });

  it('says what is wrong about each record, in the design system\'s words', () => {
    expect(needRow('below-minimum', 'Barista Basics', 'BAR-3')).toEqual({ title: 'BAR-3 is below minimum', sub: 'Barista Basics', badge: { kind: 'warn', text: 'Below minimum' } });
    expect(needRow('no-tutor', 'Entry to Care', 'CARE-1').badge).toEqual({ kind: 'bad', text: 'No tutor' });
    expect(needRow('overdue', '1004', 'Mei Chen')).toEqual({ title: 'Invoice 1004 is overdue', sub: 'Mei Chen', badge: { kind: 'bad', text: 'Overdue' } });
    expect(needRow('failing-script', 'Overdue reminders', undefined).title).toBe('Overdue reminders is failing');
  });

  it('writes the date line from what is known so far', () => {
    expect(dateLine('Wednesday 9 December', 15, 7)).toBe('Wednesday 9 December · 15 things need you · 7 sessions today');
    expect(dateLine('Wednesday 9 December', 1, undefined)).toBe('Wednesday 9 December · 1 thing needs you');
    expect(dateLine('Wednesday 9 December', 0, 1)).toBe('Wednesday 9 December · Nothing needs you · 1 session today');
  });
});
