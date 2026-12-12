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
const barista = { id: '200', values: ['Barista Basics', 'BAR-3', '2027-02-08T07:00:00.000Z', '165.00', '3'] };
// As the service lists them: the college's own kinds are 'Other', 'Cheque' or 'Credit card'; the system's have no id.
const types = [
  { id: 1, name: 'Cash', type: 'Other', active: true, systemType: false },
  { id: 12, name: 'EFTPOS terminal', type: 'Other', active: true, systemType: false },
  { id: 3, name: 'Credit card', type: 'Credit card', active: true, systemType: false },
  { id: null, name: 'Contra', type: null, active: true, systemType: true },
  { id: 5, name: 'B-Pay', type: 'Other', active: false, systemType: false },
  { id: null, name: 'Voucher', type: null, active: true, systemType: true }
];
const gets = {
  [peoplePath('id == 70')]: { rows: [sam] },
  [`/list/plain?entity=Contact&columns=firstName,lastName,email,mobilePhone&search=${encodeURIComponent('(firstName ~ "kim" or lastName ~ "kim" or email ~ "kim" or mobilePhone ~ "kim") and isCompany is false')}&pageSize=8`]: { rows: [{ id: '71', values: ['Kim', 'Tran', null, '0400555209'] }] },
  [classPath('id == 200')]: { rows: [barista] },
  '/preference/payment/type': types
};
const open = (more: object = {}, path = '/desk?contact=70&class=200') => { const calls = fakeServer({ gets, fees: { '200': 165 }, ...more }); render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>); return calls; };
const saves = (calls: { url: string; method: string; body?: unknown }[]) => calls.filter(call => call.url === '/a/v1/checkout/submitPayment');
const pay = () => screen.findByRole('region', { name: /How are they paying/ });

describe('the front desk', () => {
  it('offers only payments staff have already taken, never a card or a system kind', async () => {
    open();
    const step = await pay();
    await within(step).findByRole('radio', { name: /Cash/ });
    expect(within(step).getAllByRole('radio').map(radio => (radio.closest('label') as HTMLElement).querySelector('strong')?.textContent)).toEqual(['Cash', 'EFTPOS terminal', 'Pay later']);
    expect(step.textContent).toContain('Paying by card through onCourse is not on this screen yet');
  });

  it('saves nothing until the person at the desk has read what will happen and confirmed', async () => {
    const calls = open();
    const step = await pay();
    await userEvent.click(await within(step).findByRole('radio', { name: /EFTPOS terminal/ }));
    await userEvent.click(screen.getByRole('button', { name: 'EFTPOS terminal · $165.00' }));
    const check = within(step).getByRole('group', { name: 'Check before you confirm' });
    expect(within(check).getAllByRole('listitem').map(item => item.textContent)).toEqual([
      'Sam Lee will be enrolled in Barista Basics.',
      'An invoice for $165.00 will be created, made out to Sam Lee.',
      'A payment of $165.00 by EFTPOS terminal will be recorded as received today.',
      'onCourse will email a confirmation to each student and the invoice to the payer.'
    ]);
    expect(saves(calls)).toHaveLength(0);
    await userEvent.click(within(check).getByRole('button', { name: 'Go back' }));
    expect(saves(calls)).toHaveLength(0);
    expect(within(step).queryByRole('group', { name: 'Check before you confirm' })).toBeNull();
  });

  it('enrols and records the payment in one save, exactly the cart that was priced', async () => {
    const calls = open();
    const step = await pay();
    await userEvent.click(await within(step).findByRole('radio', { name: /Cash/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Cash received · $165.00' }));
    await userEvent.click(within(step).getByRole('button', { name: 'Confirm' }));
    const done = await screen.findByRole('region', { name: 'Enrolled' });
    expect(saves(calls).map(call => call.body)).toEqual([{
      ...quoteModel([70], [200]),
      contactNodes: quoteModel([70], [200]).contactNodes.map(node => ({ ...node, sendConfirmation: true })),
      sendInvoice: true, paymentMethodId: 1, payNow: 165, payForThisInvoice: 165
    }]);
    expect(done.textContent).toContain('Sam Lee is enrolled in Barista Basics.');
    expect(within(done).getByRole('link', { name: 'Invoice 501' }).getAttribute('href')).toBe('/list/invoices/501');
    expect(done.textContent).toContain('$165.00 recorded by Cash');
  });

  it('clears everything for the next person', async () => {
    const calls = open();
    const step = await pay();
    await userEvent.click(await within(step).findByRole('radio', { name: /Cash/ }));
    await userEvent.click(screen.getByRole('button', { name: / · \$/ }));
    await userEvent.click(within(step).getByRole('button', { name: 'Confirm' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Enrol another student' }));
    expect(await screen.findByLabelText('Find the person')).toBeTruthy();
    expect(within(screen.getByRole('complementary', { name: 'Summary' })).getByText('No student selected yet')).toBeTruthy();
    expect(screen.queryByRole('region', { name: /How are they paying/ })).toBeNull();
    expect(within(screen.getByRole('region', { name: /^At the desk today/ })).getByRole('listitem').textContent).toContain('Sam Lee in Barista Basics, $165.00 by Cash');
    expect(saves(calls)).toHaveLength(1);
  });

  it('enrols to pay later with no payment and nothing paid now', async () => {
    const calls = open();
    const step = await pay();
    await userEvent.click(within(step).getByRole('radio', { name: /Pay later/ }));
    await userEvent.click(within(step).getByRole('checkbox', { name: 'A confirmation to each student' }));
    await userEvent.click(within(step).getByRole('checkbox', { name: 'The invoice to Sam Lee' }));
    await userEvent.click(screen.getByRole('button', { name: /^Enrol and invoice|^Enrol, nothing to pay/ }));
    expect(within(step).getByRole('group', { name: 'Check before you confirm' }).textContent).toContain('No payment will be recorded. $165.00 will be owing.No emails will be sent.');
    await userEvent.click(within(step).getByRole('button', { name: 'Confirm' }));
    const done = await screen.findByRole('region', { name: 'Enrolled' });
    const body = saves(calls)[0]?.body as { paymentMethodId: unknown; payNow: number; payForThisInvoice: number; sendInvoice: boolean; contactNodes: { sendConfirmation: boolean }[] };
    expect([body.paymentMethodId, body.payNow, body.payForThisInvoice, body.sendInvoice, body.contactNodes[0]?.sendConfirmation]).toEqual([null, 0, 0, false, false]);
    expect(done.textContent).toContain('Not paid yet. $165.00 is owing.');
    expect(done.textContent).toContain('None sent');
  });

  it('puts a second person on the same invoice and says who pays', async () => {
    const calls = open();
    await pay();
    const steps = screen.getByRole('navigation', { name: 'Front desk steps' });
    await userEvent.click(within(steps).getByRole('button', { name: /Student/ }));
    const box = screen.getByLabelText('Add another person');
    await userEvent.type(box, 'kim');
    await userEvent.click(await screen.findByRole('button', { name: /^Select/ }));
    await userEvent.click(within(steps).getByRole('button', { name: /Payment/ }));
    await waitFor(() => expect(screen.getByText('One invoice, made out to Sam Lee.')).toBeTruthy());
    const step = await pay();
    await userEvent.click(await within(step).findByRole('radio', { name: /Cash/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Cash received · $330.00' }));
    await userEvent.click(within(step).getByRole('button', { name: 'Confirm' }));
    await screen.findByRole('region', { name: 'Enrolled' });
    const body = saves(calls)[0]?.body as { payerId: number; payNow: number; contactNodes: { contactId: number }[] };
    expect([body.payerId, body.payNow, body.contactNodes.map(node => node.contactId)]).toEqual([70, 330, [70, 71]]);
  });

  it('says plainly that nothing was saved when onCourse refuses', async () => {
    open({ saveRefused: 'No places available for class BAR-3' });
    const step = await pay();
    await userEvent.click(within(step).getByRole('radio', { name: /Pay later/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Enrol and invoice|^Enrol, nothing to pay/ }));
    await userEvent.click(within(step).getByRole('button', { name: 'Confirm' }));
    const alert = await within(step).findByRole('alert');
    expect(alert.textContent).toContain('Nothing was saved.');
    expect(alert.textContent).toContain('No places available for class BAR-3');
  });

  it('does not invite a second save when the outcome of the first is unknown', async () => {
    const calls = open({ saveFails: true });
    const step = await pay();
    await userEvent.click(await within(step).findByRole('radio', { name: /Cash/ }));
    await userEvent.click(screen.getByRole('button', { name: / · \$/ }));
    await userEvent.click(within(step).getByRole('button', { name: 'Confirm' }));
    const alert = await within(step).findByRole('alert');
    expect(alert.textContent).toContain('We could not confirm whether this was saved.');
    expect(within(alert).getByRole('link', { name: 'Sam Lee\'s record' }).getAttribute('href')).toBe('/list/contacts/70');
    expect(within(step).queryByRole('button', { name: 'Confirm' })).toBeNull();
    expect(saves(calls)).toHaveLength(1);
  });

  it('shows no way to pay until the cart has a price', async () => {
    open({}, '/desk');
    expect(await screen.findByLabelText('Find the person')).toBeTruthy();
    const steps = screen.getByRole('navigation', { name: 'Front desk steps' });
    expect((within(steps).getByRole('button', { name: /Payment/ }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Continue to classes' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole('region', { name: /How are they paying/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Enrol/ })).toBeNull();
  });

  it('works out change when they pay cash, and says when it is short', async () => {
    open();
    const step = await pay();
    await userEvent.click(await within(step).findByRole('radio', { name: /Cash/ }));
    const handed = within(step).getByLabelText('Cash handed over');
    await userEvent.type(handed, '200');
    expect(within(step).getByText(/Change to give/).textContent).toBe('Change to give: $35.00');
    await userEvent.clear(handed);
    await userEvent.type(handed, '150');
    expect(within(step).getByText(/Short by/).textContent).toBe('Short by $15.00');
    await userEvent.click(within(step).getByRole('radio', { name: /EFTPOS terminal/ }));
    expect(within(step).queryByLabelText('Cash handed over')).toBeNull();
  });

  it('opens at payment when a person and class come from a record, with the summary beside it and places left', async () => {
    open();
    await pay();
    const summary = within(screen.getByRole('complementary', { name: 'Summary' }));
    expect(summary.getByText('Sam Lee')).toBeTruthy();
    expect(summary.getByText('Barista Basics')).toBeTruthy();
    // The class's price and the total, both from onCourse's own pricing.
    expect(summary.getAllByText('$165.00')).toHaveLength(2);
    expect(summary.getByText('3 left').className).toBe('oc-badge oc-badge--warn');
    const steps = screen.getByRole('navigation', { name: 'Front desk steps' });
    expect(within(steps).getByRole('button', { name: /Payment/ }).getAttribute('aria-current')).toBe('step');
  });

  it('carries the one main button in the summary, named for what it does, and hides it while the check is open', async () => {
    const calls = open();
    const step = await pay();
    const summary = within(screen.getByRole('complementary', { name: 'Summary' }));
    const main = () => summary.getByRole('button', { name: /^Enrol|received|·/ }) as HTMLButtonElement;
    expect(main().textContent).toBe('Enrol');
    expect(main().disabled).toBe(true);
    expect(summary.getByText('Choose how they are paying first.')).toBeTruthy();
    await userEvent.click(await within(step).findByRole('radio', { name: /Cash/ }));
    expect(main().textContent).toBe('Cash received · $165.00');
    await userEvent.click(within(step).getByRole('radio', { name: /Pay later/ }));
    expect(main().textContent).toBe('Enrol and invoice $165.00');
    await userEvent.click(main());
    // Pressing it opens the check and saves nothing; while the check is open there is one way on, Confirm.
    expect(saves(calls)).toHaveLength(0);
    expect(within(step).getByRole('group', { name: 'Check before you confirm' })).toBeTruthy();
    expect(summary.queryByRole('button', { name: /^Enrol/ })).toBeNull();
    expect(summary.queryByRole('button', { name: 'Remove Barista Basics' })).toBeNull();
  });

  it('takes a class out from the summary, and Change goes back to the student', async () => {
    open();
    await pay();
    const summary = within(screen.getByRole('complementary', { name: 'Summary' }));
    await userEvent.click(summary.getByRole('button', { name: 'Change the student' }));
    expect(await screen.findByRole('heading', { name: 'Who is enrolling?' })).toBeTruthy();
    expect((summary.getByRole('button', { name: 'Continue to classes' }) as HTMLButtonElement).disabled).toBe(false);
    await userEvent.click(summary.getByRole('button', { name: 'Remove Barista Basics' }));
    expect(summary.getByText('No class selected yet')).toBeTruthy();
    expect(summary.getByText('$0.00')).toBeTruthy();
  });

  it('shows the desk\'s day from the start, empty until the first enrolment', async () => {
    open({}, '/desk');
    await screen.findByLabelText('Find the person');
    expect(screen.getByRole('region', { name: 'At the desk today' }).textContent).toContain('No enrolments at this desk yet');
    const summary = within(screen.getByRole('complementary', { name: 'Summary' }));
    expect((summary.getByRole('button', { name: 'Continue to classes' }) as HTMLButtonElement).disabled).toBe(true);
    expect(summary.getByText('Select a student first.')).toBeTruthy();
  });

  it('is closed, with the reason, to a role that does not include enrolling', async () => {
    const calls = open({ readOnly: ['Enrolment'] });
    expect((await screen.findByRole('alert')).textContent).toContain('Your role does not include enrolling');
    expect(screen.queryByLabelText('Find the person')).toBeNull();
    expect(saves(calls)).toHaveLength(0);
  });
});

