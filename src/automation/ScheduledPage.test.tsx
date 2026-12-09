import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { chosen, scriptBadge, standing, toScriptRuns } from './rules';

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
const open = (at = '/scheduled') => { const calls = fakeServer({ gets }); render(<MemoryRouter initialEntries={[at]}><App /></MemoryRouter>); return calls; };
const table = async () => screen.findByRole('table', { name: 'Scripts' });
const names = (region: HTMLElement) => within(region).getAllByRole('row').slice(1).map(row => row.querySelector('td div')?.textContent);
const rowOf = (region: HTMLElement, name: string) => within(within(region).getByText(name).closest('tr') as HTMLElement);

describe('automation', () => {
  it('lists what needs a look first, then the rest, then what is switched off', async () => {
    open();
    const region = await table();
    expect(names(region)).toEqual(['Nightly export', 'Overdue invoices', 'Class reminder', 'Month end', 'Welcome email', 'Old thing']);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Automation5 on');
  });

  it('gives each script a badge that tells failing, late and passing apart', async () => {
    open();
    const region = await table();
    expect(rowOf(region, 'Overdue invoices').getByText('Failing').className).toContain('oc-badge--bad');
    expect(rowOf(region, 'Nightly export').getByText('Late').className).toContain('oc-badge--warn');
    expect(rowOf(region, 'Class reminder').getByText('Passing').className).toContain('oc-badge--ok');
    expect(rowOf(region, 'Month end').getByText('No runs yet').className).toContain('oc-badge--off');
    expect(rowOf(region, 'Welcome email').getByText('When an enrolment succeeds')).toBeTruthy();
    expect(rowOf(region, 'Old thing').getByText('Disabled')).toBeTruthy();
    expect(rowOf(region, 'Overdue invoices').getByRole('img').getAttribute('aria-label')).toBe('Last 2 runs, oldest first: ran, failed');
  });

  it('filters to what needs attention and to what is switched off', async () => {
    open('/scheduled?c=attention');
    expect(names(await table())).toEqual(['Nightly export', 'Overdue invoices']);
    expect(screen.getByRole('button', { name: 'Needs attention (2)' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Disabled (1)' }));
    expect(names(await table())).toEqual(['Old thing']);
  });

  it('opens a script beside the list with its runs, and sends changes to existing onCourse', async () => {
    open('/scheduled?open=2');
    const panel = await screen.findByRole('region', { name: 'Overdue invoices' });
    expect(within(panel).getByText('Recent runs', { selector: 'h3' })).toBeTruthy();
    expect(within(panel).getAllByText('Failed').length).toBe(1);
    expect(within(panel).getByRole('link', { name: 'Change in existing onCourse' }).getAttribute('href')).toBe('/automation/script/2');
  });

  it('reads only', async () => {
    const calls = open();
    await table();
    // The menu counts overdue invoices with the list service's read-only POST; nothing else may be sent.
    expect(calls.filter(call => call.method !== 'GET' && call.url !== '/a/v1/access' && !call.url.includes('/list?entity=AbstractInvoice'))).toEqual([]);
    expect(screen.queryByRole('switch')).toBeNull();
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
  it('calls a scheduled script with no run "Not run", and one with an old run "Late"', () => {
    const made = (lastRun: object[]) => toScriptRuns({ id: 1, trigger: { type: 'Schedule', cron: { scheduleType: 'Hourly' } }, lastRun })!;
    expect(scriptBadge(made([]), now)).toEqual({ kind: 'warn', text: 'Not run' });
    expect(scriptBadge(made([{ date: '2026-12-06T04:00:00.000Z', status: 'Script executed' }]), now)).toEqual({ kind: 'warn', text: 'Late' });
    expect(scriptBadge(made([{ date: '2026-12-07T03:00:00.000Z', status: 'Script failed' }]), now)).toEqual({ kind: 'bad', text: 'Failing' });
  });
  it('keeps switched-off scripts last and out of Needs attention', () => {
    const failed = toScriptRuns({ id: 2, name: 'B', lastRun: [{ date: '2026-12-07T03:00:00.000Z', status: 'Script failed' }] })!;
    const fine = toScriptRuns({ id: 3, name: 'A' })!;
    const entries = [{ id: 1, name: 'Aardvark', on: false as const }, { id: 2, name: 'B', on: true as const, script: failed }, { id: 3, name: 'A', on: true as const, script: fine }];
    expect(chosen(entries, undefined, now).map(entry => entry.id)).toEqual([2, 3, 1]);
    expect(chosen(entries, 'attention', now).map(entry => entry.id)).toEqual([2]);
    expect(chosen(entries, 'disabled', now).map(entry => entry.id)).toEqual([1]);
  });
});
