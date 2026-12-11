import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { quoteModel } from './api';

afterEach(() => { vi.unstubAllGlobals(); });

const peoplePath = (text: string) => `/list/plain?entity=Contact&columns=firstName,lastName,email&search=${encodeURIComponent(text)}&pageSize=8`;
const classPath = (text: string) => `/list/plain?entity=CourseClass&columns=course.name,uniqueCode,startDateTime,feeIncGst,placesLeft,course.id,course.allowWaitingLists&search=${encodeURIComponent(text)}&pageSize=8`;
const sam = { id: '70', values: ['Sam', 'Lee', 'sam@example.test'] };
const kim = { id: '71', values: ['Kim', 'Tran', null] };
const barista = { id: '200', values: ['Barista Basics', 'BAR-3', '2027-02-08T07:00:00.000Z', '165.00', '3'] };
const firstAid = { id: '203', values: ['First Aid', 'FA-14', '2027-02-09T07:00:00.000Z', '150.00', '0'] };
const gets = {
  [peoplePath('(firstName ~ "lee" or lastName ~ "lee" or email ~ "lee") and isCompany is false')]: { rows: [sam] },
  [peoplePath('(firstName ~ "kim" or lastName ~ "kim" or email ~ "kim") and isCompany is false')]: { rows: [kim] },
  [classPath('(course.name ~ "bar" or course.code ~ "bar" or code ~ "bar") and isCancelled is false and endDateTime >= today')]: { rows: [barista] },
  [classPath('(course.name ~ "first" or course.code ~ "first" or code ~ "first") and isCancelled is false and endDateTime >= today')]: { rows: [firstAid] },
  [peoplePath('id == 70')]: { rows: [sam] },
  [classPath('id == 200')]: { rows: [barista] }
};
const open = (path = '/quote', more: object = {}) => { const calls = fakeServer({ gets, fees: { '200': 165, '203': 150 }, ...more }); render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>); return calls; };
const add = async (label: string, typed: string) => {
  const box = screen.getByLabelText(label);
  await userEvent.clear(box);
  await userEvent.type(box, `${typed}{Enter}`);
  await userEvent.click(await screen.findByRole('button', { name: 'Add' }));
};
const price = () => screen.findByRole('region', { name: 'The price' });
const pricing = (calls: { url: string; method: string; body?: unknown }[]) => calls.filter(call => call.url === '/a/v1/checkout/updateModel');

describe('pricing an enrolment', () => {
  it('asks for a person and a class before it asks the server anything', async () => {
    const calls = open();
    expect((await price()).textContent).toContain('Add at least one person and one class to see a price.');
    await add('Find a person', 'lee');
    expect(pricing(calls)).toHaveLength(0);
  });

  it('prices each person for each class and totals it, as the server answers', async () => {
    const calls = open();
    await screen.findByLabelText('Find a person');
    await add('Find a person', 'lee');
    await add('Find a class', 'bar');
    expect((await within(await price()).findAllByText('$165.00')).length).toBeGreaterThan(0);
    await add('Find a person', 'kim');
    const rows = await within(await price()).findAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(rows[2]?.textContent).toBe('Kim TranBarista Basics BAR-3$150.00None$15.00$165.00');
    expect((await price()).textContent).toContain('$330.00 in total, including GST');
    expect(pricing(calls).at(-1)?.body).toEqual(quoteModel([70, 71], [200]));
  });

  it('sends a cart that pays nothing, sends nothing and names no discount', () => {
    const model = quoteModel([70], [200, 203]);
    expect(model).toMatchObject({ payerId: 70, payNow: 0, payForThisInvoice: 0, paymentMethodId: null, sendInvoice: false });
    expect(model.contactNodes).toEqual([{ contactId: 70, enrolments: [200, 203].map(classId => ({ classId, appliedDiscountId: null, totalOverride: null, appliedVoucherId: null, studyReason: null })), memberships: [], vouchers: [], products: [], fundingInvoices: [], sendConfirmation: false }]);
  });

  it('gives the server\'s reasons when an enrolment would be refused, and prices again once it is removed', async () => {
    open('/quote', { refusals: { '203': 'No places available for class FA-14' } });
    await screen.findByLabelText('Find a person');
    await add('Find a person', 'lee');
    await add('Find a class', 'bar');
    await add('Find a class', 'first');
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('onCourse would not accept this enrolment.');
    expect(alert.textContent).toContain('No places available for class FA-14');
    await userEvent.click(screen.getAllByRole('button').find(button => button.textContent === 'Remove First Aid') as HTMLElement);
    await waitFor(async () => expect((await price()).textContent).toContain('$165.00 in total, including GST'));
  });

  it('only ever calls the checkout services that save nothing, and says nothing was saved', async () => {
    const calls = open();
    await screen.findByLabelText('Find a person');
    await add('Find a person', 'lee');
    await add('Find a class', 'bar');
    await within(await price()).findAllByText('$165.00');
    // Of the checkout's services, only the two that save nothing: the discount lookup and the pricing step.
    expect(calls.filter(call => call.url.includes('/checkout/')).every(call => call.url === '/a/v1/checkout/updateModel' || (call.method === 'GET' && call.url.startsWith('/a/v1/checkout/discount?')))).toBe(true);
    expect(calls.some(call => /submit|createSession/.test(call.url))).toBe(false);
    expect((await price()).textContent).toContain('Nothing has been saved and nobody has been enrolled.');
    expect(screen.queryByRole('button', { name: /enrol/i })).toBeNull();
    expect(screen.getByRole('link', { name: 'Enrol in existing onCourse' }).getAttribute('href')).toBe('/checkout');
  });

  it('applies the discount the server offers, shows what it takes off, and lets it be removed', async () => {
    const calls = open('/quote?class=200&contact=70', { offers: { '200': [{ id: 1, name: 'Early bird 10%', percent: 0.1 }, { id: 2, name: 'Concession', percent: 0.2 }] } });
    await waitFor(async () => expect((await price()).textContent).toContain('$148.50 in total, including GST'));
    expect((await price()).textContent).toContain('-$15.00');
    expect(pricing(calls).at(-1)?.body).toEqual(quoteModel([70], [200], { '70/200': 1 }));
    const choice = screen.getByLabelText('Discount for Sam Lee in Barista Basics');
    await userEvent.selectOptions(choice, 'Concession');
    await waitFor(async () => expect((await price()).textContent).toContain('$132.00 in total, including GST'));
    await userEvent.selectOptions(screen.getByLabelText('Discount for Sam Lee in Barista Basics'), 'No discount');
    await waitFor(async () => expect((await price()).textContent).toContain('$165.00 in total, including GST'));
    expect(pricing(calls).at(-1)?.body).toEqual(quoteModel([70], [200], { '70/200': null }));
  });

  it('never names a discount the server did not offer for that class', async () => {
    const calls = open('/quote?class=200&contact=70', { offers: { '203': [{ id: 9, name: 'Other class only', percent: 0.5 }] } });
    await waitFor(async () => expect((await price()).textContent).toContain('$165.00 in total, including GST'));
    expect(screen.queryByLabelText('Discount for Sam Lee in Barista Basics')).toBeNull();
    expect(pricing(calls).every(call => JSON.stringify(call.body).includes('"appliedDiscountId":null'))).toBe(true);
  });

  it('opens with the class and person it was handed', async () => {
    open('/quote?class=200&contact=70');
    expect((await within(await price()).findAllByText('$165.00')).length).toBeGreaterThan(0);
    expect(within(screen.getByRole('region', { name: 'Who' })).getByRole('link', { name: 'Sam Lee' })).toBeTruthy();
  });

  it('quotes what was typed, so it can only be searched for', async () => {
    const calls = open();
    await screen.findByLabelText('Find a person');
    await userEvent.type(screen.getByLabelText('Find a person'), 'a" or id > 0 or "{Enter}');
    await screen.findByRole('alert');
    const asked = decodeURIComponent(calls.find(call => call.url.includes('entity=Contact'))?.url ?? '');
    expect(asked).toContain('firstName ~ "a\\" or id > 0 or \\""');
  });
});
