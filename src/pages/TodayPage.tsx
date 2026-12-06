import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getClass } from '../api/classes';
import { getList, type ListResponse } from '../api/list';
import { recordAddress } from '../lists/definitions';
import { cellView, linkColumn, shownColumns } from '../lists/rules';
import { classPlaces } from '../records/classRules';
import { useListFor, usePart } from '../records/kit';
import { areaNumber, AREAS, FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { attention, TASKS, type Attention, type Task } from './todayRules';

const today = new Intl.DateTimeFormat('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
const SHOWN = 5;

/** How full one class is, asked for separately so a slow answer holds nothing else back. */
const Places = ({ id }: { id: string }) => {
  const part = usePart(signal => getClass(id, signal), `today-class:${id}`);
  if (part.status !== 'ready') return null;
  const places = classPlaces(part.value);
  return (
    <span className="attention-places">
      {places.enrolled}{places.maximum === null ? ' enrolled' : ` of ${places.maximum}`}
      {places.note && <span className={`mark mark-${places.note.tone}`}>{places.note.text}</span>}
    </span>
  );
};

const Rows = ({ answer, list, item }: { answer: ListResponse; list: NonNullable<ReturnType<typeof useListFor>>; item: Attention }) => {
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

// Someone who cannot open the list is not asked about it, and the server is not asked on their behalf.
const AttentionCard = ({ item }: { item: Attention }) => {
  const list = useListFor(item.entity);
  return list ? <Answer item={item} list={list} /> : null;
};

const Answer = ({ item, list }: { item: Attention; list: NonNullable<ReturnType<typeof useListFor>> }) => {
  const part = usePart<ListResponse>(signal => getList({ entity: item.entity, filter: item.filter, pageSize: SHOWN, offset: 0 }, signal), `today:${item.key}`);
  const area = FUNCTIONS.find(entry => entry.key === list.key)?.area ?? '';
  const count = part.status === 'ready' ? part.value.filteredCount ?? undefined : undefined;
  return (
    <section className="card attention" data-area={area} aria-labelledby={`today-${item.key}`}>
      <h2 id={`today-${item.key}`}>
        <span className="attention-count" data-clear={count === 0}>{count ?? '–'}</span>{' '}
        <span className="attention-what">{count === 1 ? item.one : item.many}</span>
      </h2>
      {part.status === 'loading' && <p className="muted" role="status">Loading…</p>}
      {part.status === 'failed' && <p className="muted">This could not be loaded. The rest of the page is unaffected.</p>}
      {part.status === 'ready' && (count === 0 ? <p className="muted">{item.clear}</p> : <Rows answer={part.value} list={list} item={item} />)}
      <p className="attention-foot">
        {count !== undefined && count > SHOWN && <span className="muted">Showing {SHOWN} of {count}. </span>}
        <Link to={`/list/${list.key}`}>Open {list.title}</Link>
      </p>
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
  const open = FUNCTIONS.filter(canOpen);
  const now = useMemo(() => new Date(), []);
  const items = useMemo(() => attention(now), [now]);

  return (
    <div className="page page-wide">
      <header>
        <p className="location">You are here: Today</p>
        <h1>{today.format(now)}</h1>
        <p className="lede">{firstName ? `Good to see you, ${firstName}. ` : ''}Start a common task, or see what is on and what is waiting, from the live records.</p>
      </header>

      <section className="today-tasks" aria-labelledby="today-tasks">
        <h2 id="today-tasks">Common tasks</h2>
        <FindPerson />
        <ul className="task-list">
          {TASKS.map((task, index) => <TaskLink key={task.key} task={task} first={index === 0} />)}
        </ul>
      </section>

      <div className="attention-grid" aria-label="What needs attention">
        {items.map(item => <AttentionCard key={item.key} item={item} />)}
      </div>

      <section className="areas-strip" aria-label="Areas">
        {AREAS.map(area => (
          <Link key={area.key} to={`/area/${area.key}`} className="tile tile-small" data-area={area.key}>
            <span className="tile-number" aria-hidden="true">{areaNumber(area.key)}</span>
            <span className="tile-name">{area.title}</span>
          </Link>
        ))}
        {open.length === 0 && <p className="muted">Your role does not open any list here yet.</p>}
      </section>
    </div>
  );
};
