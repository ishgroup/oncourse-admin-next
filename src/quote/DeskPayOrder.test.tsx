import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { byUse } from './deskRules';

afterEach(() => { vi.unstubAllGlobals(); });

const peoplePath = (text: string) => `/list/plain?entity=Contact&columns=firstName,lastName,email&search=${encodeURIComponent(text)}&pageSize=8`;
const classPath = (text: string) => `/list/plain?entity=CourseClass&columns=course.name,uniqueCode,startDateTime,feeIncGst,placesLeft,course.id,course.allowWaitingLists&search=${encodeURIComponent(text)}&pageSize=8`;
const USE = '/list/plain?entity=PaymentIn&columns=paymentMethod.id&pageSize=200&sortings=createdOn&ascending=false';
const types = [
  { id: 1, name: 'Cash', type: 'Other', active: true, systemType: false },
  { id: 4, name: 'EFT', type: 'Other', active: true, systemType: false },
  { id: 12, name: 'EFTPOS', type: 'Other', active: true, systemType: false },
  { id: null, name: 'Contra', type: null, active: true, systemType: true }
];
const base = {
  [peoplePath('id == 70')]: { rows: [{ id: '70', values: ['Sam', 'Lee', 'sam@example.test'] }] },
  [classPath('id == 200')]: { rows: [{ id: '200', values: ['Barista Basics', 'BAR-3', '2027-02-08T07:00:00.000Z', '165.00', '3', '1', 'true'] }] },
  '/preference/payment/type': types
};
const open = (gets: object) => { fakeServer({ gets: { ...base, ...gets }, fees: { '200': 165 } }); render(<MemoryRouter initialEntries={['/desk?contact=70&class=200']}><App /></MemoryRouter>); };
const names = async () => {
  const step = await screen.findByRole('region', { name: /How are they paying/ });
  await within(step).findByRole('radio', { name: /Cash/ });
  return within(step).getAllByRole('radio').map(radio => (radio.closest('label') as HTMLElement).querySelector('strong')?.textContent);
};

describe('the order of the ways to pay, as a rule', () => {
  const methods = [{ id: 1, name: 'Cash' }, { id: 4, name: 'EFT' }, { id: 12, name: 'EFTPOS' }];
  it('puts the most used first', () => { expect(byUse(methods, { 12: 9, 1: 3 }).map(method => method.name)).toEqual(['EFTPOS', 'Cash', 'EFT']); });
  it('keeps the college\'s order for ties and for anything never used', () => { expect(byUse(methods, { 4: 2, 1: 2 }).map(method => method.name)).toEqual(['Cash', 'EFT', 'EFTPOS']); });
  it('is the college\'s own order when nothing is known about use', () => { expect(byUse(methods, {}).map(method => method.name)).toEqual(['Cash', 'EFT', 'EFTPOS']); });
});

describe('the ways to pay at the front desk', () => {
  it('come most used first, with pay later last', async () => {
    open({ [USE]: { rows: [...Array.from({ length: 4 }, () => ({ id: '1', values: ['12'] })), { id: '2', values: ['1'] }, { id: '3', values: [null] }, { id: '4', values: ['8'] }] } });
    expect(await names()).toEqual(['EFTPOS', 'Cash', 'EFT', 'Pay later']);
  });
  it('keep the college\'s own order when payments cannot be listed', async () => {
    open({});
    expect(await names()).toEqual(['Cash', 'EFT', 'EFTPOS', 'Pay later']);
  });
  it('say once that choosing a way records a payment already taken', async () => {
    open({});
    await names();
    expect(screen.getAllByText('Choose how the payment was taken at the desk. This records it; it does not take the money.')).toHaveLength(1);
  });
});
