import { Link, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/http';
import { usePart, When } from '../records/kit';
import { useMedia } from '../shell/useMedia';
import { Badge, Button, Card, Chip, Chips, Panel, Primary, Row, Section, Stats, System, Table } from '../ui';
import { chosenSends, sendBadge, SEND_CHIPS, toSends, type MessageRow, type Send, type SendChip } from './rules';
import '../lists/system/list.css';

const READ = 500;
interface Loaded { sends: Send[]; read: number; more: boolean }

/** The most recent messages, newest first, by count and subject only: no recipient is read here. */
const load = async (signal: AbortSignal): Promise<Loaded> => {
  const answer = await apiRequest<{ rows?: { id: string; values: (string | null)[] }[] }>(`/list/plain?entity=Message&columns=emailSubject,type,status,createdOn,creatorKey&pageSize=${READ}&sortings=createdOn&ascending=false`, { signal });
  const rows: MessageRow[] = (answer.rows ?? []).map(row => ({ id: Number(row.id), subject: row.values[0] ?? null, type: row.values[1] ?? null, status: row.values[2] ?? null, createdOn: row.values[3] ?? null, creatorKey: row.values[4] ?? null }));
  return { sends: toSends(rows), read: rows.length, more: rows.length >= READ };
};

const Detail = ({ send, onClose }: { send: Send; onClose: () => void }) => {
  const badge = sendBadge(send);
  return (
    <Panel title={send.subject} badges={<span className="slist-badges"><Badge kind={badge.kind}>{badge.text}</Badge></span>}>
      <Section><Stats items={[{ value: send.people, label: send.people === 1 ? 'Person' : 'People' }, { value: send.failed, label: 'Failed' }, { value: send.channel, label: 'Channel' }]} /></Section>
      <Section title="When">
        <dl className="slist-facts">
          <div><dt>{send.people === 1 ? 'Sent' : 'First'}</dt><dd><When value={send.first} /></dd></div>
          {send.people > 1 && <div><dt>Last</dt><dd><When value={send.last} /></dd></div>}
        </dl>
      </Section>
      <Section>
        <div className="slist-actions">
          {send.people === 1 && <Link className="oc-btn oc-btn--primary" to={`/list/messages/${send.ids[0]}`}>Open the message</Link>}
          <Link className="oc-btn" to="/list/messages">See who it went to in Messages</Link>
          <Button onClick={onClose}>Close</Button>
        </div>
      </Section>
    </Panel>
  );
};

/**
 * Marketing, as far as onCourse records it: what was sent, when, to how many people, and whether any failed.
 * Read only. onCourse holds each message to each person separately, so a "send" here is those grouped together.
 */
export const MessagesSentPage = () => {
  const part = usePart(load, 'marketing:sent');
  const [params, setParams] = useSearchParams();
  const wide = useMedia('(min-width: 1100px)');
  const chip = SEND_CHIPS.find(item => item.key === params.get('c'))?.key;
  const openKey = params.get('open') ?? undefined;
  const go = (next: { c?: SendChip | null; open?: string | null }) => {
    const c = next.c === undefined ? chip : next.c, open = next.open === undefined ? openKey : next.open;
    setParams(Object.fromEntries(Object.entries({ c: c ?? '', open: open ?? '' }).filter(([, value]) => value)));
  };

  if (part.status === 'failed') return (
    <System className="slist"><Card className="slist-card" label="Messages sent"><p className="slist-empty" role="alert">The messages could not be read. Your role may not include messages, or onCourse could not be reached.</p></Card></System>
  );
  const sends = part.status === 'ready' ? part.value.sends : [];
  const shown = chosenSends(sends, chip);
  const opened = sends.find(send => send.key === openKey);

  return (
    <System className={opened && wide ? 'slist slist--open' : 'slist'}>
      <Card className="slist-card" label="Messages sent">
        <div className="slist-head">
          <h1 className="slist-title">Messages sent{part.status === 'ready' && <span className="slist-count">{sends.length}</span>}</h1>
          <span className="slist-head-actions"><Link className="oc-btn" to="/list/messages">All messages</Link><Link className="oc-btn" to="/area/marketing">More in marketing</Link></span>
        </div>
        <div className="slist-chips">
          <Chips label="Quick filters">
            <Chip on={!chip} onClick={() => go({ c: null, open: null })}>All</Chip>
            {SEND_CHIPS.map(item => <Chip key={item.key} on={chip === item.key} onClick={() => go({ c: item.key, open: null })}>{item.title}{part.status === 'ready' ? ` (${chosenSends(sends, item.key).length})` : ''}</Chip>)}
          </Chips>
        </div>
        {part.status === 'loading' && <p className="slist-empty" role="status">Reading recent messages.</p>}
        {part.status === 'ready' && shown.length === 0 && <p className="slist-empty">{chip ? 'No send matches that.' : 'No message has been sent.'}</p>}
        {shown.length > 0 && (
          <div className="slist-table">
            <Table label="Sends" head={['Message', 'Status', 'Sent', 'People']}>
              {shown.map(send => {
                const badge = sendBadge(send);
                return (
                  <Row key={send.key} selected={opened?.key === send.key} onOpen={() => go({ open: send.key })}>
                    <td><Primary name={send.subject} sub={send.channel} /></td>
                    <td><Badge kind={badge.kind}>{badge.text}</Badge></td>
                    <td><When value={send.first} /></td>
                    <td className="oc-num">{send.people}</td>
                  </Row>
                );
              })}
            </Table>
          </div>
        )}
        {part.status === 'ready' && (
          <p className="slist-note">
            From {part.value.more ? `the most recent ${part.value.read}` : part.value.read} {part.value.read === 1 ? 'message' : 'messages'}. onCourse keeps each message to each person separately, so messages with the same subject sent within ten minutes are shown as one send; that grouping is an estimate. Drafts, scheduling and open rates are not recorded by onCourse. This page reads only.
          </p>
        )}
      </Card>
      {opened && <div className="slist-panel"><Detail send={opened} onClose={() => go({ open: null })} /></div>}
    </System>
  );
};
