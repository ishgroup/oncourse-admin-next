/** One message to one person, as the list service gives it. */
export interface MessageRow { id: number; subject: string | null; type: string | null; status: string | null; createdOn: string | null; creatorKey: string | null }

/** Messages that went out together: the same subject and channel, from the same source, within a few minutes. */
export interface Send { key: string; subject: string; channel: Channel; first: string; last: string; people: number; failed: number; waiting: number; ids: number[] }

export type Channel = 'Email' | 'SMS' | 'Post' | 'Other';
export const channelOf = (type: string | null): Channel => /email/i.test(type ?? '') ? 'Email' : /sms/i.test(type ?? '') ? 'SMS' : /post/i.test(type ?? '') ? 'Post' : 'Other';

const WINDOW = 10 * 60 * 1000;
const isFailed = (status: string | null) => /fail/i.test(status ?? '');
const isWaiting = (status: string | null) => /queue|wait|pending/i.test(status ?? '');

/**
 * Groups single messages into sends. onCourse does not record a send as one thing, so this is an estimate: messages
 * with the same subject, channel and source belong together while each is within ten minutes of the one before it.
 * Newest send first.
 */
export const toSends = (rows: readonly MessageRow[]): Send[] => {
  const dated = rows.filter(row => row.createdOn && !Number.isNaN(new Date(row.createdOn).getTime())).sort((a, b) => (a.createdOn ?? '').localeCompare(b.createdOn ?? ''));
  const open = new Map<string, Send>();
  const sends: Send[] = [];
  for (const row of dated) {
    const subject = row.subject?.trim() || 'No subject';
    const channel = channelOf(row.type);
    const group = `${subject}\u0000${channel}\u0000${row.creatorKey ?? ''}`;
    const at = row.createdOn as string;
    const current = open.get(group);
    if (current && new Date(at).getTime() - new Date(current.last).getTime() <= WINDOW) {
      current.last = at; current.people += 1; current.ids.push(row.id);
      if (isFailed(row.status)) current.failed += 1;
      if (isWaiting(row.status)) current.waiting += 1;
    } else {
      const made: Send = { key: `${row.id}`, subject, channel, first: at, last: at, people: 1, failed: isFailed(row.status) ? 1 : 0, waiting: isWaiting(row.status) ? 1 : 0, ids: [row.id] };
      open.set(group, made);
      sends.push(made);
    }
  }
  return sends.reverse();
};

export type SendChip = 'many' | 'failed';
export const SEND_CHIPS: readonly { key: SendChip; title: string }[] = [{ key: 'many', title: 'To more than one person' }, { key: 'failed', title: 'With failures' }];
export const chosenSends = (sends: readonly Send[], chip: SendChip | undefined): Send[] =>
  chip === 'many' ? sends.filter(send => send.people > 1) : chip === 'failed' ? sends.filter(send => send.failed > 0) : [...sends];

/** How a send stands, for its badge. */
export const sendBadge = (send: Send): { kind: 'ok' | 'bad' | 'warn'; text: string } =>
  send.failed > 0 ? { kind: 'bad', text: send.failed === send.people ? 'Failed' : `${send.failed} failed` }
    : send.waiting > 0 ? { kind: 'warn', text: send.waiting === send.people ? 'Waiting to send' : `${send.waiting} waiting` }
      : { kind: 'ok', text: 'Sent' };
