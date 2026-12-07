import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { TASKS } from '../pages/todayRules';
import { AREAS } from '../registry';
import { fakeServer } from '../test-server';
import { VIEWS } from './views';

beforeEach(() => { localStorage.clear(); });
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });

const empty = { columns: [], rows: [] };
const open = (more: object = {}) => { fakeServer({ records: { CourseClass: empty, Enrolment: empty, PaymentIn: empty, AbstractInvoice: empty, Contact: empty, Application: empty, Lead: empty, AssessmentSubmission: empty, Outcome: empty, Certificate: empty, Banking: empty, Course: empty }, ...more }); render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>); };
const bar = async () => within(await screen.findByRole('group', { name: 'View for' }));
const tasks = async () => within(await screen.findByRole('region', { name: 'Common tasks' })).getAllByRole('link').map(link => link.querySelector('.task-title')?.textContent);
const menuAreas = () => [...screen.getByRole('navigation', { name: 'Main' }).querySelectorAll('a[data-number]')].map(link => link.textContent);

describe('views for a job', () => {
  it('starts on everything and offers a row of jobs', async () => {
    open();
    const views = await bar();
    expect(views.getAllByRole('button').map(button => [button.textContent, button.getAttribute('aria-pressed')])).toEqual([['Everything', 'true'], ['Front desk', 'false'], ['Programs', 'false'], ['Training', 'false'], ['Finance', 'false']]);
    expect(menuAreas()).toHaveLength(9);
  });

  it('changes the tasks, the menu and what Today watches when a job is chosen', async () => {
    open();
    await userEvent.click((await bar()).getByRole('button', { name: 'Finance' }));
    expect(await tasks()).toEqual(['Check a payment', 'Find an invoice', 'Open banking deposits', 'Look up an enrolment']);
    expect(menuAreas()).toEqual(['Finance', 'Enrolments', 'Reports']);
    expect(screen.queryByRole('region', { name: 'On today' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Coming up' })).toBeNull();
    expect(within(screen.getByRole('list', { name: 'So far today' })).getAllByRole('link')).toHaveLength(1);
    await userEvent.click((await bar()).getByRole('button', { name: 'Programs' }));
    expect((await tasks())[0]).toBe('Roll classes into a new period');
    expect(screen.getByRole('region', { name: 'Coming up' })).toBeTruthy();
  });

  it('says that a view changes what is shown and not what a role may do, and keeps every area one step away', async () => {
    open();
    await userEvent.click((await bar()).getByRole('button', { name: 'Front desk' }));
    expect((await bar()).getByText(/This changes what is shown, not what your role may do\./)).toBeTruthy();
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'All areas' }).getAttribute('href')).toBe('/areas');
  });

  it('still leaves out a task the role cannot do, whatever the view', async () => {
    open({ denied: ['Banking'] });
    await userEvent.click((await bar()).getByRole('button', { name: 'Finance' }));
    await vi.waitFor(async () => expect(await tasks()).toEqual(['Check a payment', 'Find an invoice', 'Look up an enrolment']));
  });

  it('gives each job a colour, on its pill and behind Today, and none behind any other page', async () => {
    open();
    const views = await bar();
    expect(views.getAllByRole('button').map(button => button.getAttribute('data-colour'))).toEqual([null, 'enrolments', 'programs', 'delivery', 'finance']);
    expect(screen.getByRole('main').getAttribute('data-colour')).toBeNull();
    await userEvent.click(views.getByRole('button', { name: 'Finance' }));
    expect(screen.getByRole('main').getAttribute('data-colour')).toBe('finance');
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'All areas' }));
    await vi.waitFor(() => expect(screen.getByRole('main').getAttribute('data-colour')).toBeNull());
    expect((await bar()).getByRole('button', { name: 'Finance' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('remembers the choice in this browser', async () => {
    open();
    await userEvent.click((await bar()).getByRole('button', { name: 'Training' }));
    expect(localStorage.getItem('oncourse-next:view')).toBe('training');
  });

  it('is not offered to a front-line role, which already has its own screen', async () => {
    open({ denied: ['Account'] });
    await screen.findByRole('navigation', { name: 'Main' });
    await vi.waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toBeTruthy());
    expect(screen.queryByRole('group', { name: 'View for' })).toBeNull();
  });

  it('names only tasks and areas that exist', () => {
    const taskKeys = new Set(TASKS.map(task => task.key)), areaKeys = new Set<string>(AREAS.map(area => area.key));
    for (const view of VIEWS) {
      expect((view.tasks ?? []).filter(key => !taskKeys.has(key))).toEqual([]);
      expect((view.areas ?? []).filter(key => !areaKeys.has(key))).toEqual([]);
    }
  });
});
