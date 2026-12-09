import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, ShoppingCart, UserPlus } from 'lucide-react';
import { apiRequest } from '../api/http';
import { getList, type ListResponse } from '../api/list';
import { withRetry } from '../api/retry';
import { getRecentScripts } from '../automation/ScriptsGlance';
import { LISTS, recordAddress, type ListDefinition } from '../lists/definitions';
import { cellView, linkColumn, shownColumns } from '../lists/rules';
import { usePart, type Part } from '../records/kit';
import { FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { loadSessions } from '../timetable/SessionTable';
import type { TimetableSession } from '../timetable/rules';
import { Badge, Button, Card, System } from '../ui';
import { dateLine, figures, greeting, needRow, NEEDS_SHOWN, versusLastWeek, type NeedRow } from './dashboardRules';
import { attention, type Attention } from './todayRules';
import './dashboard.css';

const longDate = new Intl.DateTimeFormat('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
const clockTime = new Intl.DateTimeFormat('en-AU', { hour: 'numeric', minute: '2-digit' });
const PER_KIND = 5;

type Answer = Part<ListResponse>;
const countOf = (part: Answer | undefined): number | undefined => part?.status === 'ready' ? part.value.filteredCount ?? part.value.rows.length : undefined;

/** Asks each question once, of a list this person may open. A refused or slow answer holds nothing else back. */
const useAnswers = (asks: readonly { key: string; entity: string; filter: string; pageSize: number }[]): Readonly<Record<string, Answer>> => {
  const [answers, setAnswers] = useState<Readonly<Record<string, Answer>>>({});
  const signature = asks.map(ask => `${ask.key}:${ask.filter}`).join('|');
  useEffect(() => {
    const controller = new AbortController();
    setAnswers(Object.fromEntries(asks.map(ask => [ask.key, { status: 'loading' } as const])));
    for (const ask of asks) {
      getList({ entity: ask.entity, filter: ask.filter, pageSize: ask.pageSize, offset: 0 }, controller.signal).then(
        value => { if (!controller.signal.aborted) setAnswers(current => ({ ...current, [ask.key]: { status: 'ready', value } })); },
        () => { if (!controller.signal.aborted) setAnswers(current => ({ ...current, [ask.key]: { status: 'failed' } })); }
      );
    }
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  return answers;
};

/** The records an answer names, as name and detail, by the columns the question asked for. */
const named = (answer: ListResponse, item: Attention): { id: string; name: string; detail?: string }[] => {
  const columns = shownColumns(answer.columns);
  const nameAt = columns.findIndex(column => column.attribute === item.name);
  const linked = nameAt >= 0 ? nameAt : Math.max(0, linkColumn(columns, answer.rows));
  const detailColumn = columns.find(column => column.attribute === item.detail) ?? columns.find((_, index) => index !== linked);
  return answer.rows.map(row => ({
    id: row.id,
    name: cellView(row.values[columns[linked]?.valueIndex ?? 0], columns[linked]?.type).text || 'Record',
    detail: detailColumn ? cellView(row.values[detailColumn.valueIndex], detailColumn.type).text || undefined : undefined
  }));
};

interface Need extends NeedRow { key: string; to: string; here: boolean }

const Figure = ({ label, value, sub, to, tone }: { label: string; value: number | undefined; sub?: string; to?: string; tone?: 'ok' | 'bad' }) => (
  <Card className="dash-figure" label={label}>
    <p className="dash-figure-label">{label}</p>
    <p className="dash-figure-value">{value ?? '–'}</p>
    {sub && <p className={`dash-figure-sub${tone ? ` dash-figure-sub--${tone}` : ''}`}>{to ? <Link to={to}>{sub}</Link> : sub}</p>}
  </Card>
);

export const DashboardPage = () => {
  const { canOpen, canEnrol, state } = useSession();
  const navigate = useNavigate();
  const firstName = state.status === 'signed-in' ? state.user.firstName : '';
  const now = useMemo(() => new Date(), []);
  const may = (key: string) => { const entry = FUNCTIONS.find(item => item.key === key); return entry !== undefined && canOpen(entry); };
  const listFor = (entity: string): ListDefinition | undefined => {
    const open = LISTS.filter(list => list.entity === entity && FUNCTIONS.some(entry => entry.key === list.key && canOpen(entry)));
    return open.find(list => !list.legacyListPath.includes('?')) ?? open[0];
  };

  // Needs you: the problems in the design system's order, then the work queues two colleges showed.
  const needs = useMemo(() => attention(now).filter(item => item.group === 'waiting' && listFor(item.entity)), [now, canOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const counted = useMemo(() => figures(now).filter(figure => listFor(figure.entity)), [now, canOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const answers = useAnswers([
    ...needs.map(item => ({ key: item.key, entity: item.entity, filter: item.filter, pageSize: PER_KIND })),
    ...counted.flatMap(figure => [{ key: `figure:${figure.key}`, entity: figure.entity, filter: figure.filter, pageSize: 1 }, ...(figure.compare ? [{ key: `before:${figure.key}`, entity: figure.entity, filter: figure.compare, pageSize: 1 }] : [])])
  ]);
  const scripts = usePart(signal => may('automation') ? getRecentScripts(signal) : Promise.resolve([]), 'dash:scripts');

  // Today's sessions, and how many there are this week (the week's count asks only which sessions there are).
  const seesTimetable = may('timetable');
  const day = useMemo(() => ({ from: new Date(now.getFullYear(), now.getMonth(), now.getDate()), to: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) }), [now]);
  const sessions = usePart<TimetableSession[]>(signal => seesTimetable ? loadSessions(day.from, day.to, signal) : Promise.resolve([]), 'dash:sessions');
  const week = usePart<number>(signal => {
    if (!seesTimetable) return Promise.resolve(0);
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    const next = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7);
    return withRetry(() => apiRequest<{ id: number }[]>('/timetable/session', { method: 'POST', body: { from: monday.toISOString(), to: next.toISOString() }, signal })).then(found => found.length);
  }, 'dash:week');

  const failing = scripts.status === 'ready' ? scripts.value.filter(script => script.failed) : [];
  const rows: Need[] = [
    ...needs.flatMap(item => {
      const answer = answers[item.key];
      const list = listFor(item.entity);
      if (answer?.status !== 'ready' || !list) return [];
      return named(answer.value, item).map(record => ({ key: `${item.key}:${record.id}`, ...needRow(item.key, record.name, record.detail), to: recordAddress(list, record.id), here: list.recordHere }));
    }),
    ...failing.map(script => ({ key: `script:${script.id}`, ...needRow('failing-script', script.name, undefined), to: `/automation/script/${script.id}`, here: false }))
  ];
  // The problems first, in the design system's order; failing scripts sit with them, before the work queues.
  const order = ['below-minimum', 'no-tutor', 'overdue', 'failing-script', 'payment-pending', 'failed', 'applications', 'marking', 'leads'];
  rows.sort((a, b) => order.indexOf(a.key.startsWith('script:') ? 'failing-script' : a.key.split(':')[0] ?? '') - order.indexOf(b.key.startsWith('script:') ? 'failing-script' : b.key.split(':')[0] ?? ''));
  // The total is said once every question has been answered or refused; a refused one adds nothing.
  const total = needs.every(item => answers[item.key] !== undefined && answers[item.key]?.status !== 'loading') && scripts.status !== 'loading'
    ? needs.reduce((sum, item) => sum + (countOf(answers[item.key]) ?? 0), 0) + failing.length
    : undefined;
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? rows : rows.slice(0, NEEDS_SHOWN);
  const today = sessions.status === 'ready' ? [...sessions.value].sort((a, b) => a.start.localeCompare(b.start)) : undefined;

  const figure = (key: string) => countOf(answers[`figure:${key}`]);
  const invoices = listFor('AbstractInvoice');
  const enrolments = listFor('Enrolment');

  return (
    <System className="dash">
      <header className="dash-head">
        <div>
          <h1 className="dash-title">{greeting(now.getHours())}{firstName ? `, ${firstName}` : ''}</h1>
          <p className="oc-sub dash-date" aria-live="polite">{dateLine(longDate.format(now), total, seesTimetable ? today?.length : undefined)}</p>
        </div>
        <div className="dash-actions">
          {may('contacts') && <Button icon={UserPlus} onClick={() => navigate('/people/new')}>Add a person</Button>}
          {canEnrol !== false && <Button primary icon={ShoppingCart} onClick={() => navigate('/desk')}>Quick enrol</Button>}
        </div>
      </header>

      <div className="dash-figures">
        {enrolments && <Figure label="Enrolments, last 7 days" value={figure('enrolments')} sub={versusLastWeek(figure('enrolments'), countOf(answers['before:enrolments']))} tone={(figure('enrolments') ?? 0) >= (countOf(answers['before:enrolments']) ?? 0) ? 'ok' : undefined} />}
        {invoices && <Figure label="Invoices this month" value={figure('invoices')} sub="Open invoices" to={`/list/${invoices.key}`} />}
        {seesTimetable && <Figure label="Sessions this week" value={week.status === 'ready' ? week.value : undefined} sub={today ? `${today.length} today` : undefined} />}
        {invoices && <Figure label="Overdue invoices" value={figure('overdue')} sub={figure('overdue') ? 'Open the overdue ones' : 'None overdue'} to={figure('overdue') ? `/list/${invoices.key}?c=overdue` : undefined} tone={figure('overdue') ? 'bad' : undefined} />}
      </div>

      <div className="dash-columns">
        <Card className="dash-card" label="Needs you">
          <div className="dash-card-head">
            <h2 className="dash-card-title">Needs you{total !== undefined ? ` (${total})` : ''}</h2>
            <p className="oc-sub">Below minimum, no tutor, overdue, failing, stuck payments</p>
          </div>
          {total === undefined && rows.length === 0 && <p className="oc-sub dash-empty" role="status">Loading…</p>}
          {total === 0 && <p className="dash-empty">Nothing needs you right now.</p>}
          <ul className="dash-rows">
            {shown.map(row => {
              const inner = <><span className="dash-row-text"><span className="dash-row-title">{row.title}</span>{row.sub && <span className="oc-sub">{row.sub}</span>}</span><Badge kind={row.badge.kind}>{row.badge.text}</Badge><ChevronRight className="oc-ic" aria-hidden="true" /></>;
              return <li key={row.key}>{row.here ? <Link className="dash-row" to={row.to}>{inner}</Link> : <a className="dash-row" href={row.to}>{inner}</a>}</li>;
            })}
          </ul>
          {rows.length > NEEDS_SHOWN && <p className="dash-more"><Button onClick={() => setShowAll(!showAll)}>{showAll ? 'Show fewer' : `Show ${rows.length - NEEDS_SHOWN} more`}</Button></p>}
          {total !== undefined && total > rows.length && <p className="oc-sub dash-more">Showing up to {PER_KIND} of each kind; each list has the rest.</p>}
        </Card>

        {seesTimetable && (
          <Card className="dash-card" label="Today's sessions">
            <div className="dash-card-head">
              <h2 className="dash-card-title">Today's sessions</h2>
              <Link to="/timetable">Timetable</Link>
            </div>
            {sessions.status === 'loading' && <p className="oc-sub dash-empty" role="status">Loading…</p>}
            {sessions.status === 'failed' && <p className="dash-empty">Today's sessions could not be loaded. The rest of the page is unaffected.</p>}
            {today?.length === 0 && <p className="dash-empty">No sessions today.</p>}
            <ul className="dash-rows">
              {today?.map(session => (
                <li key={session.id}>
                  <Link className="dash-row dash-session" to={session.classId ? `/list/classes/${session.classId}` : '/timetable'}>
                    <span className="dash-time">{clockTime.format(new Date(session.start)).replace(' ', '')}</span>
                    <span className="dash-row-text">
                      <span className="dash-row-title">{session.name ?? 'Session'}</span>
                      <span className="oc-sub">{session.room ?? 'No room set'}{' · '}{session.tutors && session.tutors.length > 0 ? session.tutors.join(', ') : <span className="dash-no-tutor">No tutor</span>}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </System>
  );
};
