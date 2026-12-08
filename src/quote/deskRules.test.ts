import { describe, expect, it } from 'vitest';
import { canOpenStage, cashChange, firstStage, isCash, nextStage } from './deskRules';

describe('front desk steps', () => {
  it('opens each step only once the one before it has what it needs', () => {
    expect(canOpenStage('student', { people: 0, classes: 0 })).toBe(true);
    expect(canOpenStage('classes', { people: 0, classes: 0 })).toBe(false);
    expect(canOpenStage('classes', { people: 1, classes: 0 })).toBe(true);
    expect(canOpenStage('payment', { people: 1, classes: 0 })).toBe(false);
    expect(canOpenStage('payment', { people: 1, classes: 2 })).toBe(true);
    expect(nextStage('student')).toBe('classes');
    expect(nextStage('payment')).toBeUndefined();
    expect(firstStage({ people: 0, classes: 1 })).toBe('student');
    expect(firstStage({ people: 1, classes: 0 })).toBe('classes');
    expect(firstStage({ people: 1, classes: 1 })).toBe('payment');
  });
});

describe('cash at the desk', () => {
  it('knows cash by name', () => {
    expect(isCash('Cash')).toBe(true);
    expect(isCash('Cash cheque')).toBe(true);
    expect(isCash('EFTPOS')).toBe(false);
    expect(isCash(undefined)).toBe(false);
  });

  it('works out change to the cent, says what is short, and ignores what is not a number', () => {
    expect(cashChange(245.5, '300')).toEqual({ change: 54.5 });
    expect(cashChange(0.3, '0.30')).toEqual({ change: 0 });
    expect(cashChange(245.5, '$200.00')).toEqual({ short: 45.5 });
    expect(cashChange(10, 'ten')).toBeUndefined();
    expect(cashChange(10, '')).toBeUndefined();
  });
});
