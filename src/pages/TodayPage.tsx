import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getClass } from '../api/classes';
import { getList, type ListResponse } from '../api/list';
import { ScriptsGlance } from '../automation/ScriptsGlance';
import { LISTS, recordAddress, type ListDefinition } from '../lists/definitions';
import { cellView, linkColumn, shownColumns } from '../lists/rules';
import { classPlaces } from '../records/classRules';
import { FillStrip } from '../records/FillStrip';
import { useListFor, usePart, type Part } from '../records/kit';
import { FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { useClock } from '../timetable/clock';
import { DayTimeline } from '../timetable/DayTimeline';
import { loadSessions, SessionTable, useSessionExtras } from '../timetable/SessionTable';
import type { TimetableSession } from '../timetable/rules';
import { GENERAL_TASKS } from '../views/views';
import { useView } from '../views/ViewContext';
import { attention, brief, tasksFor, type Attention, type Task } from './todayRules';

const today = new Intl.DateTimeFormat('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
const SHOWN = 5;

/** How full one class is, asked for separately so a slow answer holds nothing else back. */
const Places = ({ id }: { id: string }) => {
  const part = usePart(signal => getClass(id, signal), `today-class:${id}`);
  if (part.status !== 'ready') return null;
  const places = classPlaces(part.value);
  return (
    <span className="attention-places">
      <FillStrip enrolled={places.enrolled} maximum={places.maximum} minimum={places.minimum} cancelled={part.value.isCancelled} />
      <span>{places.enrolled}{places.maximum === null ? ' enrolled' : ` of ${places.maximum}`}</span>
      {places.note && <span className={`mark mark-${places.note.tone}`}>{places.note.text}</span>}
    </span>
  );
};

const Rows = ({ answer, list, item }: { answer: ListResponse; list: ListDefinition; item: Attention }) => {
  const columns = shownColumns(answer.columns);
  const named = columns.findIndex(column => column.attribute === item.name);
  const linked = named >= 0 ? named : Math.max(0, linkColumn(columns, answer.rows));
  const chosen = columns.find(column => column.attribute === item.detail);
  const others = chosen ? [chosen] : columns.filter((_, index) => index !== linked);
  return (
    <ul className="plain-list">
      {answer.rows.map(row => {
        const name = cellView(row.values[columns[linked]?.valueIndex ?? 0], columns[linked]?.type).text || 'Open';
        // The first other thing the list says about this record, as a quiet second line.
        const detail = others.map(column => cellView(row.values[column.valueIndex], column.type)).find(view => view.text)?.text;
        const to = recordAddress(list, row.id);
        return (
          <li key={row.id} className={item.places ? 'attention-stacked' : undefined}>
            <span className="attention-name">
              {list.recordHere ? <Link to={to}>{name}</Link> : <a href={to}>{name}</a>}
              {detail && <span className="quiet"> {detail}</span>}
            </span>
            {item.places && <Places id={row.id} />}
          </li>
        );
      })}
    </ul>
  );
};

type Answers = Readonly<Record<string, Part<ListResponse>>>;
const countOf = (part: Part<ListResponse> | undefined): number | undefined => part?.status === 'ready' ? part.value.filteredCount ?? part.value.rows.length : undefined;

/**
 * Asks each question once. Someone who cannot open a list is not asked about it, and the server is not asked
 * on their behalf. Each answer arrives on its own, so a slow or refused one holds nothing else back.
 */
const useAnswers = (items: readonly Attention[], lists: Readonly<Record<string, ListDefinition | undefined>>): Answers => {
  const [answers, setAnswers] = useState<Answers>({});
  const asked = items.filter(item => lists[item.entity]).map(item => item.key).join(',');
  useEffect(() => {
    const controller = new AbortController();
    setAnswers(Object.fromEntries(items.filter(item => lists[item.entity]).map(item => [item.key, { status: 'loading' } as const])));
    for (const item of items.filter(candidate => lists[candidate.entity])) {
      getList({ entity: item.entity, filter: item.filter, pageSize: SHOWN, offset: 0 }, controller.signal).then(
        value => { if (!controller.signal.aborted) setAnswers(current => ({ ...current, [item.key]: { status: 'ready', value } })); },
        () => { if (!controller.signal.aborted) setAnswers(current => ({ ...current, [item.key]: { status: 'failed' } })); }
      );
    }
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked]);
  return answers;
};

/** One thing that is waiting: how many, what, who, and the way to all of them. */
const Waiting = ({ item, list, part }: { item: Attention; list: ListDefinition; part: Part<ListResponse> | undefined }) => {
  const area = FUNCTIONS.find(entry => entry.key === list.key)?.area ?? '';
  const count = countOf(part);
  return (
    <section className={item.places ? 'waiting waiting-stacked' : 'waiting'} data-area={area} aria-labelledby={`today-${item.key}`}>
      <h3 id={`today-${item.key}`}>
        <span className="waiting-count">{count ?? '–'}</span>{' '}
        <span className="waiting-what">{count === 1 ? item.one : item.many}</span>
      </h3>
      <div className="waiting-who">
        {(!part || part.status === 'loading') && <p className="muted" role="status">Loading…</p>}
        {part?.status === 'failed' && <p className="muted">This could not be loaded. The rest of the page is unaffected.</p>}
        {part?.status === 'ready' && <Rows answer={part.value} list={list} item={item} />}
      </div>
      <p className="waiting-foot">
        {count !== undefined && count > SHOWN && <span className="muted">Showing {SHOWN} of {count}. </span>}
        <Link to={`/list/${list.key}`}>Open {list.title}</Link>
      </p>
    </section>
  );
};

/** Today's sessions, in the timetable's own rows: on now, how full, where, and whether the roll is marked. */
const NARROW = '(max-width: 760px)';
const useNarrow = () => {
  const query = typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(NARROW) : undefined;
  const [narrow, setNarrow] = useState(query?.matches ?? false);
  useEffect(() => {
    if (!query) return;
    const change = () => setNarrow(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, [query]);
  return narrow;
};

const OnToday = ({ now, onCount }: { now: Date; onCount: (count: number | undefined) => void }) => {
  const from = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate()), [now]);
  const to = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), [now]);
  const part = usePart<TimetableSession[]>(signal => loadSessions(from, to, signal), 'today:sessions');
  const sessions = useMemo(() => part.status === 'ready' ? [...part.value].sort((a, b) => a.start.localeCompare(b.start)) : undefined, [part]);
  const { classes, marks } = useSessionExtras(sessions, now);
  // What is shown keeps time while the page stays open; what was fetched for today does not change.
  const clock = useClock();
  const [shape, setShape] = useState<'timeline' | 'list'>('timeline');
  // A timeline cannot be read on a narrow screen, so there the list is shown instead.
  const narrow = useNarrow();
  useEffect(() => { onCount(sessions?.length); }, [sessions, onCount]);
  return (
    <section className="today-block" aria-labelledby="today-on">
      <div className="today-block-head">
        <h2 id="today-on">On today</h2>
        <Link to="/timetable">The next two weeks</Link>
      </div>
      {part.status === 'loading' && <p className="muted" role="status">Loading…</p>}
      {part.status === 'failed' && <p className="muted">Today's classes could not be loaded. The rest of the page is unaffected.</p>}
      {sessions && sessions.length === 0 && <p className="today-empty">No classes are on today.</p>}
      {sessions && sessions.length > 0 && (
        <>
          {!narrow && <div className="view-switch" role="group" aria-label="Show today's classes as">
            <button type="button" aria-pressed={shape === 'timeline'} onClick={() => setShape('timeline')}>Timeline</button>
            <button type="button" aria-pressed={shape === 'list'} onClick={() => setShape('list')}>List</button>
          </div>}
          {shape === 'timeline' && !narrow
            ? <div className="card today-timeline"><DayTimeline sessions={sessions} day={from} now={clock} classes={classes} marks={marks} /></div>
            : <div className="card today-sessions"><SessionTable sessions={sessions} now={clock} classes={classes} marks={marks} showHead /></div>}
        </>
      )}
    </section>
  );
};

/** One common task. It is left out for a person whose role does not open what it leads to. */
const TaskLink = ({ task, first }: { task: Task; first: boolean }) => {
  const { canEnrol } = useSession();
  const list = useListFor(task.needs === 'enrol' ? '' : task.needs);
  if (task.needs === 'enrol' ? canEnrol === false : !list) return null;
  const to = task.to.startsWith('list:') ? `/list/${list?.key ?? ''}` : task.to;
  return (
    <li>
      <Link to={to} className={first ? 'task task-first' : 'task'}>
        <span className="task-title">{task.title}</span>
        <span className="task-about">{task.about}</span>
      </Link>
    </li>
  );
};

/** Looking someone up is the start of most desk work, so it is on the page rather than a menu away. */
const FindPerson = () => {
  const contacts = useListFor('Contact');
  const navigate = useNavigate();
  const [typed, setTyped] = useState('');
  if (!contacts) return null;
  const find = (event: FormEvent) => { event.preventDefault(); navigate(typed.trim() ? `/list/${contacts.key}?q=${encodeURIComponent(typed.trim())}` : `/list/${contacts.key}`); };
  return (
    <form className="list-search today-find" role="search" aria-label="Find a person" onSubmit={find}>
      <label htmlFor="today-find">Find a person</label>
      <input id="today-find" type="search" value={typed} onChange={event => setTyped(event.target.value)} placeholder="Name or email" autoComplete="off" />
      <button type="submit" className="button">Find</button>
    </form>
  );
};

export const TodayPage = () => {
  const { canOpen, state } = useSession();
  const firstName = state.status === 'signed-in' ? state.user.firstName : '';
  const now = useMemo(() => new Date(), []);
  const { view } = useView();
  // A view narrows what Today watches to what that job acts on.
  const items = useMemo(() => attention(now).filter(item => !view.today || view.today.includes(item.key)), [now, view]);
  const tasks = tasksFor(view.tasks ?? GENERAL_TASKS);
  // The list each question is asked of, for this person. A question about a list they cannot open is dropped.
  const lists = useMemo(() => Object.fromEntries(items.map(item => {
    const open = LISTS.filter(list => list.entity === item.entity && FUNCTIONS.some(entry => entry.key === list.key && canOpen(entry)));
    return [item.entity, open.find(list => !list.legacyListPath.includes('?')) ?? open[0]];
  })), [items, canOpen]);
  const answers = useAnswers(items, lists);
  const [onToday, setOnToday] = useState<number | undefined>(undefined);
  const timetable = FUNCTIONS.find(entry => entry.key === 'timetable');
  const seesTimetable = timetable !== undefined && canOpen(timetable);

  const asked = items.filter(item => lists[item.entity]);
  const soFar = asked.filter(item => item.group === 'so-far');
  const waiting = asked.filter(item => item.group === 'waiting');
  const ahead = asked.filter(item => item.group === 'ahead');
  const open = waiting.filter(item => countOf(answers[item.key]) !== 0);
  const clear = waiting.filter(item => countOf(answers[item.key]) === 0);
  const said = brief(seesTimetable && view.sessions ? onToday : undefined, waiting.map(item => ({ count: countOf(answers[item.key]), one: item.one, many: item.many })));

  return (
    <div className="page page-wide today-page">
      <header className="today-head">
        <p className="location">You are here: Today</p>
        <h1>{today.format(now)}</h1>
        <p className="today-brief" aria-live="polite">{firstName ? `Good to see you, ${firstName}. ` : ''}{said}</p>
      </header>

      <section className="today-tasks" aria-labelledby="today-tasks">
        <h2 id="today-tasks" className="visually-hidden">Common tasks</h2>
        <FindPerson />
        <ul className="task-list">
          {tasks.map((task, index) => <TaskLink key={task.key} task={task} first={index === 0} />)}
        </ul>
      </section>

      {soFar.length > 0 && (
        <ul className="today-figures" aria-label="So far today">
          {soFar.map(item => {
            const list = lists[item.entity];
            const count = countOf(answers[item.key]);
            return list && (
              <li key={item.key}>
                <Link to={`/list/${list.key}`} className="today-figure" data-clear={count === 0}>
                  <span className="today-figure-count">{count ?? '–'}</span> <span>{count === 1 ? item.one : item.many}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {seesTimetable && view.sessions && <OnToday now={now} onCount={setOnToday} />}

      {waiting.length > 0 && (
        <section className="today-block" aria-labelledby="today-waiting">
          <div className="today-block-head"><h2 id="today-waiting">Needs attention</h2></div>
          {open.length > 0 && (
            <div className="card waiting-list">
              {open.map(item => { const list = lists[item.entity]; return list && <Waiting key={item.key} item={item} list={list} part={answers[item.key]} />; })}
            </div>
          )}
          {clear.length > 0 && <p className="today-empty">{open.length === 0 ? 'Nothing is waiting on you. ' : ''}{clear.map(item => item.clear).join(' ')}</p>}
        </section>
      )}

      {ahead.length > 0 && (
        <section className="today-block" aria-labelledby="today-ahead">
          <div className="today-block-head"><h2 id="today-ahead">Coming up</h2></div>
          <div className="card waiting-list">
            {ahead.map(item => {
              const list = lists[item.entity];
              if (!list) return null;
              return countOf(answers[item.key]) === 0 ? <p key={item.key} className="muted waiting-none">{item.clear}</p> : <Waiting key={item.key} item={item} list={list} part={answers[item.key]} />;
            })}
          </div>
        </section>
      )}

      {/* Automation is everyone's concern in the general view; a job's own view keeps to that job. */}
      {view.key === 'all' && <ScriptsGlance />}

      {FUNCTIONS.filter(canOpen).length === 0 && <p className="muted">Your role does not open any list here yet.</p>}
    </div>
  );
};
