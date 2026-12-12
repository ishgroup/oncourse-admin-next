import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { applyVouchers, payAmounts, tidyVoucherCode, voucherProblem, type DeskVoucher } from './deskRules';

afterEach(() => { vi.unstubAllGlobals(); });

const peoplePath = (text: string) => `/list/plain?entity=Contact&columns=firstName,lastName,email&search=${encodeURIComponent(text)}&pageSize=8`;
const classPath = (text: string) => `/list/plain?entity=CourseClass&columns=course.name,uniqueCode,startDateTime,feeIncGst,placesLeft,course.id,course.allowWaitingLists&search=${encodeURIComponent(text)}&pageSize=8`;
const voucherPath = (code: string) => `/list/plain?entity=Voucher&columns=product.name,code,expiryDate,redemptionValue,product.maxCoursesRedemption,redeemableBy.id,status&search=${encodeURIComponent(`code is "${code}"`)}&pageSize=2`;
const row = (id: string, code: string, remaining: string, more: { perCourse?: string; forContact?: string; status?: string } = {}) =>
  ({ rows: [{ id, values: ['Gift voucher', code, '2027-12-01', remaining, more.perCourse ?? null, more.forContact ?? null, more.status ?? 'Active'] }] });
const gets = {
  [peoplePath('id == 70')]: { rows: [{ id: '70', values: ['Sam', 'Lee', 'sam@example.test'] }] },
  [classPath('id == 200')]: { rows: [{ id: '200', values: ['Barista Basics', 'BAR-3', '2027-02-08T07:00:00.000Z', '165.00', '3', '1', 'true'] }] },
  '/preference/payment/type': [{ id: 1, name: 'Cash', type: 'Other', active: true, systemType: false }],
  [voucherPath('GIFT50')]: row('9', 'GIFT50', '50.00'),
  [voucherPath('GIFT200')]: row('10', 'GIFT200', '200.00'),
  [voucherPath('SPENT')]: row('11', 'SPENT', '0.00', { status: 'Redeemed' }),
  [voucherPath('OLD')]: row('12', 'OLD', '40.00', { status: 'Expired' }),
  [voucherPath('COURSE')]: row('13', 'COURSE', '0.00', { perCourse: '12' }),
  [voucherPath('THEIRS')]: row('14', 'THEIRS', '80.00', { forContact: '99' }),
  [voucherPath('MINE')]: row('15', 'MINE', '80.00', { forContact: '70' }),
  [voucherPath('NOPE')]: { rows: [] }
};
type Call = { url: string; method: string; body?: unknown };
const open = () => { const calls = fakeServer({ gets, fees: { '200': 165 } }); render(<MemoryRouter initialEntries={['/desk?contact=70&class=200']}><App /></MemoryRouter>); return calls; };
const saves = (calls: Call[]) => calls.filter(call => call.url === '/a/v1/checkout/submitPayment').map(call => call.body as Record<string, unknown>);
const pay = async () => screen.findByRole('region', { name: /How are they paying/ });
const apply = async (step: HTMLElement, code: string) => {
  await userEvent.type(within(step).getByLabelText('Gift voucher code'), code);
  await userEvent.click(within(step).getByRole('button', { name: 'Apply' }));
};
const voucher = (more: Partial<DeskVoucher> = {}): DeskVoucher => ({ id: 9, name: 'Gift voucher', code: 'GIFT50', remaining: 50, expires: null, status: 'Active', forContactId: null, perCourse: false, ...more });

describe('a voucher code, as typed', () => {
  it('is letters, digits and dashes, with spaces taken out', () => {
    expect([tidyVoucherCode(' ab12 cd34 '), tidyVoucherCode('GIFT-50')]).toEqual(['ab12cd34', 'GIFT-50']);
  });
  it('is refused if it could be read as part of a search', () => {
    expect([tidyVoucherCode('x" or id > "0'), tidyVoucherCode('a*'), tidyVoucherCode(''), tidyVoucherCode('ab')]).toEqual([undefined, undefined, undefined, undefined]);
  });
});

describe('whether a voucher can be used at the desk', () => {
  it('can when it is active, holds money and is not tied to someone else', () => {
    expect(voucherProblem(voucher(), 70, [])).toBeUndefined();
    expect(voucherProblem(voucher({ forContactId: 70 }), 70, [])).toBeUndefined();
  });
  it('cannot when there is no such code, or it is cancelled', () => {
    expect(voucherProblem(undefined, 70, [])).toBe('The code you have entered was incorrect or not available.');
    expect(voucherProblem(voucher({ status: 'Cancelled' }), 70, [])).toBe('The code you have entered was incorrect or not available.');
  });
  it('cannot when it is redeemed, expired, already added or empty', () => {
    expect(voucherProblem(voucher({ status: 'Redeemed' }), 70, [])).toMatch(/already been redeemed/);
    expect(voucherProblem(voucher({ status: 'Expired' }), 70, [])).toMatch(/has expired/);
    expect(voucherProblem(voucher(), 70, [9])).toBe('This code was already added.');
    expect(voucherProblem(voucher({ remaining: 0 }), 70, [])).toBe('This voucher has no money left on it.');
  });
  it('sends a voucher for particular courses to the existing checkout', () => {
    expect(voucherProblem(voucher({ perCourse: true, remaining: 0 }), 70, [])).toMatch(/particular courses.*Checkout in existing onCourse/);
  });
  it('cannot when it belongs to someone who is not the payer', () => {
    expect(voucherProblem(voucher({ forContactId: 99 }), 70, [])).toMatch(/only be used by the person it belongs to/);
  });
});

describe('what vouchers pay', () => {
  it('a voucher smaller than the total pays all it holds', () => {
    expect(applyVouchers(165, [{ id: 9, remaining: 50 }])).toEqual({ applied: { 9: 50 }, covered: 50, left: 115 });
  });
  it('a voucher larger than the total pays only the total', () => {
    expect(applyVouchers(165, [{ id: 10, remaining: 200 }])).toEqual({ applied: { 10: 165 }, covered: 165, left: 0 });
  });
  it('several pay in the order added, and one that is not needed pays nothing', () => {
    expect(applyVouchers(165, [{ id: 9, remaining: 50 }, { id: 10, remaining: 200 }, { id: 15, remaining: 80 }])).toEqual({ applied: { 9: 50, 10: 115 }, covered: 165, left: 0 });
  });
  it('is exact to the cent', () => {
    expect(applyVouchers(0.3, [{ id: 1, remaining: 0.1 }, { id: 2, remaining: 0.1 }])).toEqual({ applied: { 1: 0.1, 2: 0.1 }, covered: 0.2, left: 0.1 });
  });
});

describe('the amounts sent with the enrolment', () => {
  it('with no voucher are as before: all by the way of paying, or nothing when paying later', () => {
    expect(payAmounts(165, 0, 1)).toEqual({ paymentMethodId: 1, payNow: 165, payForThisInvoice: 165 });
    expect(payAmounts(165, 0, null)).toEqual({ paymentMethodId: null, payNow: 0, payForThisInvoice: 0 });
  });
  it('with a voucher for part: the rest by the way of paying, and the whole towards the invoice', () => {
    expect(payAmounts(165, 50, 1)).toEqual({ paymentMethodId: 1, payNow: 115, payForThisInvoice: 165 });
  });
  it('with a voucher for all of it: no way of paying and no money', () => {
    expect(payAmounts(165, 165, 1)).toEqual({ paymentMethodId: null, payNow: 0, payForThisInvoice: 165 });
  });
  it('with a voucher for part and the rest later: only the voucher part towards the invoice', () => {
    expect(payAmounts(165, 50, null)).toEqual({ paymentMethodId: null, payNow: 0, payForThisInvoice: 50 });
  });
});

describe('a gift voucher at the front desk', () => {
  it('reduces what is left to pay, and the rest is recorded by the way of paying', async () => {
    const calls = open();
    const step = await pay();
    await apply(step, 'GIFT50');
    expect((await within(step).findByRole('status')).textContent).toBe('Gift voucher pays $50.00. $115.00 left to pay.');
    expect(within(step).getByText(/\$0\.00 stays on the voucher/)).toBeTruthy();
    await userEvent.click(await within(step).findByRole('radio', { name: /Cash/ }));
    await userEvent.click(within(step).getByRole('button', { name: 'Enrol and record $115.00 by Cash' }));
    const check = within(step).getByRole('group', { name: 'Check before you confirm' });
    expect(within(check).getAllByRole('listitem').map(item => item.textContent).slice(1, 4)).toEqual([
      'An invoice for $165.00 will be created, made out to Sam Lee.',
      '$50.00 will be taken from gift voucher GIFT50. This cannot be undone here.',
      'A payment of $115.00 by Cash will be recorded as received today.'
    ]);
    expect(saves(calls)).toHaveLength(0);
    await userEvent.click(within(check).getByRole('button', { name: 'Confirm' }));
    const done = await screen.findByRole('region', { name: 'Enrolled' });
    expect(saves(calls)).toHaveLength(1);
    expect(saves(calls)[0]).toMatchObject({ redeemedVouchers: { 9: 50 }, paymentMethodId: 1, payNow: 115, payForThisInvoice: 165, payerId: 70 });
    expect(within(done).getByText('$50.00 paid by gift voucher, and $115.00 recorded by Cash')).toBeTruthy();
  });
  it('pays the whole amount when it holds enough, and no way of paying is asked for', async () => {
    const calls = open();
    const step = await pay();
    await apply(step, 'GIFT200');
    expect((await within(step).findByRole('status')).textContent).toBe('Gift voucher pays the whole $165.00. Nothing else to pay.');
    expect(within(step).getByText(/\$35\.00 stays on the voucher/)).toBeTruthy();
    expect(within(step).queryByRole('radio')).toBeNull();
    await userEvent.click(within(step).getByRole('button', { name: 'Enrol, paid by gift voucher' }));
    await userEvent.click(within(step).getByRole('button', { name: 'Confirm' }));
    await screen.findByRole('region', { name: 'Enrolled' });
    expect(saves(calls)[0]).toMatchObject({ redeemedVouchers: { 10: 165 }, paymentMethodId: null, payNow: 0, payForThisInvoice: 165 });
  });
  it('can pay part with the rest left owing', async () => {
    const calls = open();
    const step = await pay();
    await apply(step, 'GIFT50');
    await userEvent.click(await within(step).findByRole('radio', { name: /Pay later/ }));
    await userEvent.click(within(step).getByRole('button', { name: 'Enrol, to pay later' }));
    expect(within(step).getByText('No payment will be recorded. $115.00 will be owing.')).toBeTruthy();
    await userEvent.click(within(step).getByRole('button', { name: 'Confirm' }));
    await screen.findByRole('region', { name: 'Enrolled' });
    expect(saves(calls)[0]).toMatchObject({ redeemedVouchers: { 9: 50 }, paymentMethodId: null, payNow: 0, payForThisInvoice: 50 });
  });
  it('can be removed again, and the amount to pay goes back', async () => {
    const calls = open();
    const step = await pay();
    await apply(step, 'GIFT50');
    await userEvent.click(await within(step).findByRole('button', { name: /^Remove/ }));
    expect(within(step).queryByRole('status')).toBeNull();
    await userEvent.click(await within(step).findByRole('radio', { name: /Cash/ }));
    await userEvent.click(within(step).getByRole('button', { name: 'Enrol and record $165.00 by Cash' }));
    await userEvent.click(within(step).getByRole('button', { name: 'Confirm' }));
    await screen.findByRole('region', { name: 'Enrolled' });
    expect(saves(calls)[0]).toMatchObject({ redeemedVouchers: {}, paymentMethodId: 1, payNow: 165, payForThisInvoice: 165 });
  });
  it.each([
    ['NOPE', 'The code you have entered was incorrect or not available.'],
    ['SPENT', 'The voucher code you have entered has already been redeemed.'],
    ['OLD', 'The voucher code you have entered has expired and cannot be used.'],
    ['COURSE', 'This voucher pays for enrolments in particular courses, not an amount of money. Redeem it in Checkout in existing onCourse.'],
    ['THEIRS', 'This voucher can only be used by the person it belongs to. It can pay when they are the first person chosen.']
  ])('says why %s cannot be used, and applies nothing', async (code, why) => {
    open();
    const step = await pay();
    await apply(step, code);
    expect((await within(step).findByRole('alert')).textContent).toBe(why);
    expect(within(step).queryByRole('list', { name: 'Gift vouchers applied' })).toBeNull();
  });
  it('accepts a voucher that belongs to the payer', async () => {
    open();
    const step = await pay();
    await apply(step, 'MINE');
    expect((await within(step).findByRole('status')).textContent).toBe('Gift voucher pays $80.00. $85.00 left to pay.');
  });
  it('does not look up a code that could be read as a search', async () => {
    const calls = open();
    const step = await pay();
    await apply(step, 'x" or id > "0');
    expect((await within(step).findByRole('alert')).textContent).toMatch(/letters and numbers/);
    expect(calls.filter(call => call.url.includes('entity=Voucher'))).toHaveLength(0);
  });
  it('will not add the same voucher twice', async () => {
    open();
    const step = await pay();
    await apply(step, 'GIFT50');
    await within(step).findByRole('status');
    await apply(step, 'GIFT50');
    expect((await within(step).findByRole('alert')).textContent).toBe('This code was already added.');
  });
});
