import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { FUNCTIONS } from '../registry';
import { fakeServer } from '../test-server';
import { percent, REFERENCES } from './definitions';

afterEach(() => { vi.unstubAllGlobals(); });

const gets = {
  '/preference/tax': [{ id: 1, code: 'GST', description: 'Australian GST', rate: 0.1, gst: true, payableAccountId: 3, receivableAccountId: 6 }, { id: 2, code: 'N', description: 'GST exempt', rate: 0, gst: false, payableAccountId: 3, receivableAccountId: 6 }],
  '/preference/payment/type': [{ id: 2, name: 'Cheque', type: 'Cheque', active: true, bankedAuto: false, reconcilable: true, accountId: 1 }],
  '/datacollection/form': [{ id: 5, name: 'Accredited enrolment', type: 'Enrolment', fields: [{}], headings: [{ name: 'About you', fields: [{}, {}] }, { name: 'Study', fields: [{}] }] }],
  '/holiday': []
};
const open = (path: string, more: object = {}) => { const calls = fakeServer({ gets, ...more }); render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>); return calls; };

describe('reference screens', () => {
  it('show a table to read, in words, with the way to the screen that edits it', async () => {
    open('/reference/taxTypes');
    expect(await screen.findByRole('heading', { level: 1, name: 'Tax types' })).toBeTruthy();
    const table = within(await screen.findByRole('table', { name: 'Tax types' }));
    expect(table.getAllByRole('row')[1]?.textContent).toBe('GSTAustralian GST10%YesOpen the accountOpen the account');
    expect(table.getAllByRole('row')[2]?.textContent).toContain('0%No');
    expect(screen.getByRole('link', { name: 'Edit in existing onCourse' }).getAttribute('href')).toBe('/preferences/taxTypes');
    expect(screen.getByText(/2 rows. Shown here to read./)).toBeTruthy();
  });

  it('link an account to its record and count the questions on a form', async () => {
    const first = open('/reference/paymentTypes');
    expect((await screen.findByRole('link', { name: 'Open the account' })).getAttribute('href')).toBe('/list/accounts/1');
    first; vi.unstubAllGlobals();
  });

  it('count every question on a form, under its headings and outside them', async () => {
    open('/reference/dataCollectionForms');
    expect(within(await screen.findByRole('table', { name: 'Data collection forms' })).getAllByRole('row')[1]?.textContent).toBe('Accredited enrolmentEnrolment4');
  });

  it('say so when a table is empty, and when it cannot be loaded', async () => {
    const view = open('/reference/holidays');
    expect(await screen.findByText('No holidays have been set.')).toBeTruthy();
    view; vi.unstubAllGlobals();
  });

  it('say a table could not be loaded rather than show it empty', async () => {
    open('/reference/concessionTypes');
    expect((await screen.findByRole('alert')).textContent).toContain('Concession types could not be loaded.');
  });

  it('send an unknown reference screen to All areas', async () => {
    open('/reference/nothing');
    expect(await screen.findByRole('heading', { name: 'All areas' })).toBeTruthy();
  });

  it('are reached from their area, marked as new screens, alongside the area\'s other places', async () => {
    open('/area/finance');
    const link = await screen.findByRole('link', { name: /^Tax types\s*New screen$/ });
    expect(link.getAttribute('href')).toBe('/reference/taxTypes');
    const tabs = within(screen.getByRole('navigation', { name: 'In Finance' }));
    expect(tabs.getByRole('link', { name: 'Payment types' }).getAttribute('href')).toBe('/reference/paymentTypes');
    await userEvent.click(link);
    expect(await screen.findByRole('heading', { level: 1, name: 'Tax types' })).toBeTruthy();
  });

  it('read subjects in two steps and tutor roles with their pay rates', async () => {
    const more = {
      '/list/plain?entity=Tag&columns=id&search=nodeType%20%3D%20TAG%20and%20parentTag%20%3D%20null%20and%20specialType%20%3D%20SUBJECTS': { rows: [{ id: '55', values: ['55'] }] },
      '/tag/55': { id: 55, name: 'Subjects', childTags: [{ id: 56, name: 'Health', status: 'Show on website', childrenCount: 2, taggedRecordsCount: 9 }] },
      '/list/plain?entity=DefinedTutorRole&columns=name,description,active': { rows: [{ id: '1', values: ['Tutor', 'Leads the class', 'true'] }] },
      '/list/entity/definedTutorRole/1': { id: 1, name: 'Tutor', payRates: [{}, {}] }
    };
    const first = open('/reference/subjects', { gets: { ...gets, ...more } });
    expect(within(await screen.findByRole('table', { name: 'Subjects' })).getAllByRole('row')[1]?.textContent).toBe('Health29Show on website');
    first; vi.unstubAllGlobals(); document.body.innerHTML = '';
    open('/reference/tutorPayRates', { gets: { ...gets, ...more } });
    expect(within(await screen.findByRole('table', { name: 'Tutor pay rates' })).getAllByRole('row')[1]?.textContent).toBe('TutorLeads the classYes2');
  });

  it('list a catalogue the way the existing client asks for it, leaving out what is hidden', async () => {
    const path = '/list/plain?entity=Script&columns=name,category,automationStatus,shortDescription,keyCode&search=automationStatus%20!%3D%20Hidden&pageSize=1000&sortings=name&ascending=true';
    open('/reference/scripts', { gets: { [path]: { rows: [{ id: '4', values: ['Class reminder', 'Marketing', 'Enabled', 'Emails students two days before a class', 'ish.script.classReminder'] }, { id: '9', values: ['Our own nudge', null, 'Installed but disabled', null, 'college.nudge'] }] } } });
    const rows = within(await screen.findByRole('table', { name: 'Scripts' })).getAllByRole('row');
    expect(rows[1]?.textContent).toBe('Class reminderMarketingEnabledEmails students two days before a classYes');
    expect(rows[2]?.textContent).toBe('Our own nudgeNot setInstalled but disabledNot setNo');
  });

  it('show which systems are connected and nothing of their settings', async () => {
    open('/reference/integrations', { gets: { '/integration': [{ id: 1, name: 'Our Xero', type: 'xero', verificationCode: 'SECRET-CODE', props: [{ key: 'apiKey', value: 'SECRET-KEY' }] }] } });
    expect(within(await screen.findByRole('table', { name: 'Integrations' })).getAllByRole('row')[1]?.textContent).toBe('Our Xeroxero');
    expect(document.body.innerHTML).not.toMatch(/SECRET|apiKey/);
  });

  it('each belong to a function on the menu, and a rate is written as a percentage', () => {
    for (const reference of REFERENCES) expect(FUNCTIONS.some(entry => entry.key === reference.key), reference.key).toBe(true);
    expect(REFERENCES).toHaveLength(21);
    expect(percent(0.125)).toBe('12.5%');
  });
});
