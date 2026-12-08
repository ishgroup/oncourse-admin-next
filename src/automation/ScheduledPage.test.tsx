import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { standing, toScriptRuns } from './rules';

afterEach(() => { vi.unstubAllGlobals(); });

const ago = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString();
const listPath = `/list/plain?entity=Script&columns=name,automationStatus&search=${encodeURIComponent('automationStatus != Hidden')}&pageSize=1000&sortings=name&ascending=true`;
const script = (id: number, name: string, trigger: object, lastRun: object[]) => ({ id, name, shortDescription: `About ${name}`, trigger, lastRun });
const daily = { type: 'Schedule', cron: { scheduleType: 'Daily morning (about 6am)' } };
const gets = {
  [listPath]: { rows: [{ id: '1', values: ['Class reminder', 'Enabled'] }, { id: '2', values: ['Overdue invoices', 'Enabled'] }, { id: '3', values: ['Nightly export', 'Enabled'] }, { id: '4', values: ['Welcome email', 'Enabled'] }, { id: '5', values: ['Old thing', 'Installed but Disabled'] }, { id: '6', values: ['Month end', 'Enabled'] }] },
  '/list/entity/script/1': script(1, 'Class reminder', daily, [{ date: ago(5), status: 'Script executed' }, { date: ago(29), status: 'Script executed' }]),
  '/list/entity/script/2': script(2, 'Overdue invoices', daily, [{ date: ago(4), status: 'Script failed' }, { date: ago(28), status: 'Script executed' }]),
  '/list/entity/script/3': script(3, 'Nightly export', { type: 'Schedule', cron: { scheduleType: 'Daily evening (about 8pm)' } }, [{ date: ago(80), status: 'Script executed' }]),
  '/list/entity/script/4': script(4, 'Welcome email', { type: 'Enrolment successful' }, []),
  '/list/entity/script/6': script(6, 'Month end', { type: 'Schedule', cron: { scheduleType: 'Custom', custom: '0 0 6 1 * ?' } }, [])
};
const open = () => { const calls = fakeServer({ gets }); render(<MemoryRouter initialEntries={['/scheduled']}><App /></MemoryRouter>); return calls; };
const rowOf = (region: HTMLElement, name: string) => within(within(region).getByRole('link', { name }).closest('tr') as HTMLElement);

describe('scheduled activity', () => {
  it('sums up what is switched on and names what needs a look', async () => {
    open();
    const lede = await screen.findByText(/on a schedule and/);
    expect(lede.textContent).toBe('4 scripts run on a schedule and 1 when something happens. 2 need a look: Overdue invoices, Nightly export.');
  });

  it('puts a failed run and a missed run first, and says which is which', async () => {
    open();
    const region = await screen.findByRole('region', { name: 'Runs on a schedule' });
    expect(within(region).getAllByRole('link').map(link => link.textContent)).toEqual(['Nightly export', 'Overdue invoices', 'Class reminder', 'Month end']);
    expect(rowOf(region, 'Overdue invoices').getByText('Failed on its last run').className).toContain('mark-bad');
    expect(rowOf(region, 'Nightly export').getByText('Has not run when expected')).toBeTruthy();
    expect(rowOf(region, 'Class reminder').getByText('Ran').className).toContain('mark-ok');
    expect(rowOf(region, 'Class reminder').getByRole('img').getAttribute('aria-label')).toBe('Last 2 runs, newest first: ran, ran');
  });

  it('does not call a custom schedule or a quiet event late', async () => {
    open();
    const scheduled = await screen.findByRole('region', { name: 'Runs on a schedule' });
    expect(rowOf(scheduled, 'Month end').getByText('No run recorded').className).toBe('mark');
    expect(rowOf(scheduled, 'Month end').getByText('0 0 6 1 * ?')).toBeTruthy();
    const events = screen.getByRole('region', { name: 'Runs when something happens' });
    expect(rowOf(events, 'Welcome email').getByText('When an enrolment succeeds')).toBeTruthy();
    expect(rowOf(events, 'Welcome email').getByText('No run recorded').className).toBe('mark');
  });

  it('reads only, leaves switched-off scripts out, and links each script to where it is changed', async () => {
    const calls = open();
    const region = await screen.findByRole('region', { name: 'Runs on a schedule' });
    expect(within(region).getByRole('link', { name: 'Class reminder' }).getAttribute('href')).toBe('/automation/script/1');
    expect(screen.queryByText('Old thing')).toBeNull();
    expect(screen.getByText(/1 more script is installed and switched off\./)).toBeTruthy();
    // The menu counts overdue invoices with the list service's read-only POST; nothing else may be sent.
    expect(calls.filter(call => call.method !== 'GET' && call.url !== '/a/v1/access' && !call.url.includes('/list?entity=AbstractInvoice'))).toEqual([]);
  });

  it('says so when the role may not read automation', async () => {
    fakeServer({});
    render(<MemoryRouter initialEntries={['/scheduled']}><App /></MemoryRouter>);
    expect((await screen.findByRole('alert')).textContent).toContain('The scripts could not be read.');
  });
});

describe('scheduled rules', () => {
  const now = new Date('2026-12-07T04:00:00.000Z');
  it('writes an event in words', () => {
    expect(toScriptRuns({ id: 1, trigger: { type: 'On create and edit', entityName: 'CourseClass' } })?.when).toBe('When a course class is created or changed');
    expect(toScriptRuns({ id: 1, trigger: { type: 'On create', entityName: 'Enrolment' } })?.when).toBe('When an enrolment is created');
    expect(toScriptRuns({ id: 1, trigger: { type: 'Class cancelled' } })?.when).toBe('When a class is cancelled');
    expect(toScriptRuns({ id: 1 })?.kind).toBe('demand');
  });
  it('allows an hourly script three hours and a weekly one eight days', () => {
    const made = (scheduleType: string, hoursAgo: number) => toScriptRuns({ id: 1, trigger: { type: 'Schedule', cron: { scheduleType } }, lastRun: [{ date: new Date(now.getTime() - hoursAgo * 3600000).toISOString(), status: 'Script executed' }] });
    expect(standing(made('Hourly', 2)!, now).text).toBe('Ran');
    expect(standing(made('Hourly', 4)!, now).text).toBe('Has not run when expected');
    expect(standing(made('Weekly (Monday about 7am)', 7 * 24)!, now).text).toBe('Ran');
    expect(standing(made('Weekly (Monday about 7am)', 9 * 24)!, now).text).toBe('Has not run when expected');
  });
});
