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

describe('the summary card', () => {
  it('prices a class as onCourse priced it once there is a price, for everyone enrolling in it', async () => {
    const { classPrice } = await import('./deskRules');
    const lines = [{ classId: 200, total: 165 }, { classId: 200, total: 148.5 }, { classId: 300, total: 90 }];
    expect(classPrice({ id: 200, fee: 165 }, 2, lines)).toBe(313.5);
    expect(classPrice({ id: 300, fee: 100 }, 2, lines)).toBe(90);
  });
  it('uses the listed fee for each person before there is a price, and no figure when there is no fee', async () => {
    const { classPrice } = await import('./deskRules');
    expect(classPrice({ id: 200, fee: 165 }, 0, undefined)).toBe(165);
    expect(classPrice({ id: 200, fee: 165 }, 2, undefined)).toBe(330);
    expect(classPrice({ id: 200, fee: 0.1 }, 3, [])).toBe(0.3);
    expect(classPrice({ id: 200, fee: null }, 1, undefined)).toBeUndefined();
  });
  it('labels the main button with what pressing it does', async () => {
    const { mainLabel } = await import('./deskRules');
    expect(mainLabel('student', { kind: 'undecided' })).toBe('Continue to classes');
    expect(mainLabel('classes', { kind: 'undecided' })).toBe('Continue to payment');
    expect(mainLabel('payment', { kind: 'undecided' })).toBe('Enrol');
    expect(mainLabel('payment', { kind: 'free' })).toBe('Enrol, nothing to pay');
    expect(mainLabel('payment', { kind: 'voucher' })).toBe('Enrol, paid by gift voucher');
    expect(mainLabel('payment', { kind: 'later', amount: '$950.00' })).toBe('Enrol and invoice $950.00');
    expect(mainLabel('payment', { kind: 'paid', amount: '$165.00', by: 'Cash' })).toBe('Cash received · $165.00');
    expect(mainLabel('payment', { kind: 'paid', amount: '$165.00', by: 'EFTPOS terminal' })).toBe('EFTPOS terminal · $165.00');
  });
});
