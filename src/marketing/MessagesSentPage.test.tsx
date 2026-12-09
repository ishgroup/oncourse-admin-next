import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { channelOf, chosenSends, sendBadge, toSends, type MessageRow } from './rules';

afterEach(() => { vi.unstubAllGlobals(); });

const row = (id: number, subject: string | null, createdOn: string, more: Partial<MessageRow> = {}): MessageRow => ({ id, subject, type: 'email', status: 'sent', createdOn, creatorKey: 'k', ...more });
const ROWS: MessageRow[] = [
  row(1, 'Your class starts soon', '2026-12-01T09:00:00.000Z'), row(2, 'Your class starts soon', '2026-12-01T09:01:00.000Z'), row(3, 'Your class starts soon', '2026-12-01T09:08:00.000Z', { status: 'failed' }),
  row(4, 'Your class starts soon', '2026-12-03T09:00:00.000Z'),
  row(5, 'Invoice reminder', '2026-12-02T10:00:00.000Z', { type: 'sms' }), row(6, null, '2026-12-02T11:00:00.000Z', { status: 'queued' })
];
const answer = { rows: ROWS.map(item => ({ id: String(item.id), values: [item.subject, item.type, item.status, item.createdOn, item.creatorKey] })) };
const PATH = '/list/plain?entity=Message&columns=emailSubject,type,status,createdOn,creatorKey&pageSize=500&sortings=createdOn&ascending=false';
const open = (at = '/marketing', gets: Record<string, unknown> = { [PATH]: answer }) => { const calls = fakeServer({ gets }); render(<MemoryRouter initialEntries={[at]}><App /></MemoryRouter>); return calls; };

describe('grouping messages into sends', () => {
  it('puts messages with the same subject and channel within ten minutes together, newest send first', () => {
    const sends = toSends(ROWS);
    expect(sends.map(send => [send.subject, send.people, send.failed])).toEqual([['Your class starts soon', 1, 0], ['No subject', 1, 0], ['Invoice reminder', 1, 0], ['Your class starts soon', 3, 1]]);
    expect(sends[3]?.ids).toEqual([1, 2, 3]);
  });
  it('keeps the same subject apart when the channel or the source differs', () => {
    expect(toSends([row(1, 'Hi', '2026-12-01T09:00:00.000Z'), row(2, 'Hi', '2026-12-01T09:01:00.000Z', { type: 'sms' }), row(3, 'Hi', '2026-12-01T09:02:00.000Z', { creatorKey: 'other' })])).toHaveLength(3);
  });
  it('names the channel and the standing', () => {
    expect([channelOf('email'), channelOf('SMS'), channelOf('post'), channelOf(null)]).toEqual(['Email', 'SMS', 'Post', 'Other']);
    const [, waiting, , mixed] = toSends(ROWS);
    expect(sendBadge(mixed!)).toEqual({ kind: 'bad', text: '1 failed' });
    expect(sendBadge(waiting!)).toEqual({ kind: 'warn', text: 'Waiting to send' });
    expect(chosenSends(toSends(ROWS), 'many').map(send => send.people)).toEqual([3]);
    expect(chosenSends(toSends(ROWS), 'failed')).toHaveLength(1);
  });
});

describe('messages sent', () => {
  it('lists sends with how many people each went to, and says the grouping is an estimate', async () => {
    open();
    const table = await screen.findByRole('table', { name: 'Sends' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(4);
    expect(within(rows[3]!).getByText('1 failed').className).toContain('oc-badge--bad');
    expect(rows[3]!.textContent).toContain('3');
    expect(screen.getByText(/that grouping is an estimate/)).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Messages sent4');
  });
  it('filters to sends with failures and opens one beside the list', async () => {
    open();
    await screen.findByRole('table', { name: 'Sends' });
    fireEvent.click(screen.getByRole('button', { name: 'With failures (1)' }));
    const rows = within(screen.getByRole('table', { name: 'Sends' })).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(1);
    fireEvent.click(rows[0]!);
    const panel = within(await screen.findByRole('region', { name: 'Your class starts soon' }));
    expect(panel.getAllByText('Email').length).toBeGreaterThan(0);
    expect(panel.getByRole('link', { name: 'See who it went to in Messages' }).getAttribute('href')).toBe('/list/messages');
  });
  it('reads counts and subjects only, and sends nothing', async () => {
    const calls = open();
    await screen.findByRole('table', { name: 'Sends' });
    const read = calls.filter(call => call.url.includes('entity=Message'));
    expect(read.map(call => call.url)).toEqual([`/a/v1${PATH}`]);
    expect(read[0]?.url).not.toMatch(/contact|firstName|lastName|email(?!Subject)/);
    expect(calls.filter(call => call.method !== 'GET' && call.url !== '/a/v1/access' && !call.url.includes('/list?entity=AbstractInvoice'))).toEqual([]);
  });
  it('is where Marketing in the menu goes', async () => {
    open('/');
    expect((await within(await screen.findByRole('navigation', { name: 'Main' })).findByRole('link', { name: 'Marketing' })).getAttribute('href')).toBe('/marketing');
  });
  it('says so when the messages cannot be read', async () => {
    open('/marketing', {});
    expect((await screen.findByRole('alert')).textContent).toContain('The messages could not be read.');
  });
});
