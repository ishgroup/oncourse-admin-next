import { useEffect, useState, type ReactNode } from 'react';
import { FullLink } from '../shell/FullLink';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ApiError } from '../api/http';
import { getList, type ListResponse } from '../api/list';
import { listByKey, LISTS, recordAddress, type ListDefinition } from '../lists/definitions';
import { RollTable } from '../lists/RollTable';
import { whenParts } from '../lists/rules';
import { areaByKey, FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { Band } from '../shell/Band';
import { OriginContext, useLinkState } from '../shell/origin';

/** A part of a record that loads on its own, so one slow or refused part never hides the rest. */
export type Part<T> = { status: 'loading' } | { status: 'ready'; value: T } | { status: 'failed' };

export const usePart = <T,>(load: (signal: AbortSignal) => Promise<T>, key: string): Part<T> => {
  const [part, setPart] = useState<Part<T>>({ status: 'loading' });
  useEffect(() => {
    setPart({ status: 'loading' });
    const controller = new AbortController();
    load(controller.signal)
      .then(value => setPart({ status: 'ready', value }))
      .catch(() => { if (!controller.signal.aborted) setPart({ status: 'failed' }); });
    return () => controller.abort();
    // The loader is rebuilt on every render; the key says which record the part belongs to.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return part;
};

export const Section = ({ title, count, children }: { title: string; count?: number; children: ReactNode }) => (
  <section className="card record-section" aria-label={title}>
    <h2>{title}{count !== undefined && <span className="count"> {count}</span>}</h2>
    {children}
  </section>
);

export const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  // Zero is an answer; only a missing value is "not set".
  <div className="fact"><dt>{label}</dt><dd>{children === 0 ? '0' : children || <span className="quiet">Not set</span>}</dd></div>
);

export const When = ({ value }: { value: string | null | undefined }) => {
  const parts = whenParts(value);
  return parts ? <><span className="nowrap">{parts.day}</span>, <span className="nowrap">{parts.time}</span></> : null;
};

export const Day = ({ value }: { value: string | null | undefined }) => <>{whenParts(value)?.day}</>;

export const PartNote = ({ part, empty }: { part: Part<unknown[]>; empty: string }) => {
  if (part.status === 'loading') return <p className="muted">Loading…</p>;
  if (part.status === 'failed') return <p className="muted">This part could not be loaded. The rest of the record is unaffected.</p>;
  return part.value.length === 0 ? <p className="muted">{empty}</p> : null;
};

/**
 * The list a record of this type is reached through: the plain list of that type if this person may open it
 * (Contacts, not Students), otherwise any list of the type they may open.
 */
export const useListFor = (entity: string): ListDefinition | undefined => {
  const { canOpen } = useSession();
  const open = LISTS.filter(list => list.entity === entity && FUNCTIONS.some(entry => entry.key === list.key && canOpen(entry)));
  return open.find(list => !list.legacyListPath.includes('?')) ?? open[0];
};

/** A link to another record, on its page here if it has one. Plain text when this person cannot open that list. */
export const RecordLink = ({ entity, id, children }: { entity: string; id: number | null | undefined; children: ReactNode }) => {
  const list = useListFor(entity);
  const state = useLinkState();
  if (!list || id === null || id === undefined) return <>{children}</>;
  const to = recordAddress(list, String(id));
  return list.recordHere ? <FullLink to={to} state={state}>{children}</FullLink> : <a href={to}>{children}</a>;
};

/**
 * Records of one type that belong to the record on screen, drawn from that type's own list so they show the
 * columns this person already chose. `search` is in the server's search language and must use a numeric id only.
 */
export const RelatedList = ({ title, entity, search, empty, linkAttribute, recordKey, known = [], peek }: { title: string; entity: string; search: string; empty: string; linkAttribute?: string; recordKey: string; /** What unfolds under a row, so a related record can be read without leaving this page. */ peek?: (id: string) => ReactNode; /** What the page already says about every row, such as the student's name on a student's page. A column that only repeats one of these is left out. */ known?: readonly (string | null | undefined)[] }) => {
  const list = useListFor(entity);
  const part = usePart<ListResponse>(signal => getList({ entity, search, pageSize: 50, offset: 0 }, signal), `${entity}:${recordKey}`);
  if (!list) return null;
  const said = known.filter((value): value is string => Boolean(value));
  return (
    <Section title={title} count={part.status === 'ready' ? part.value.filteredCount ?? undefined : undefined}>
      {part.status === 'ready' && part.value.rows.length > 0
        ? <RollTable columns={part.value.columns} rows={part.value.rows} alreadySaid={said} peek={peek} recordHref={row => recordAddress(list, row)} inApp={list.recordHere} linkAttribute={linkAttribute} />
        : <PartNote part={part.status === 'ready' ? { status: 'ready', value: part.value.rows } : part} empty={empty} />}
      {part.status === 'ready' && typeof part.value.filteredCount === 'number' && part.value.filteredCount > part.value.rows.length && (
        <p className="muted">Showing the first {part.value.rows.length} of {part.value.filteredCount}.</p>
      )}
    </Section>
  );
};

interface FrameProps<T> {
  /** What one of these is called, in a sentence: "class", "invoice". */
  noun: string;
  load: (id: string, signal: AbortSignal) => Promise<T>;
  title: (record: T) => string;
  /** `replace` puts a newer copy of the record in the frame, after a save. */
  children: (record: T, id: string, replace: (next: T) => void) => ReactNode;
}

/**
 * The frame every single-record page stands in: the area band saying where you are, the way back to the list,
 * the link to the existing screen for editing, and the loading and failure states. The record's own parts are
 * drawn only once the record has loaded, so nothing is asked about a record that does not exist.
 */
export const RecordFrame = <T,>({ noun, load, title, children }: FrameProps<T>) => {
  const { listKey = '', id = '' } = useParams();
  const list = listByKey(listKey);
  const { canOpen } = useSession();
  const [record, setRecord] = useState<{ status: 'loading' } | { status: 'ready'; value: T } | { status: 'error'; message: string; missing: boolean }>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const valid = /^\d+$/.test(id);

  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    setRecord({ status: 'loading' });
    load(id, controller.signal)
      .then(value => setRecord({ status: 'ready', value }))
      .catch(error => {
        if (controller.signal.aborted) return;
        const failure = error instanceof ApiError ? error.failure : undefined;
        setRecord({ status: 'error', message: failure === 'forbidden' ? `Your role does not allow this ${noun}.` : failure === 'rejected' ? `There is no ${noun} with this number.` : `The ${noun} could not be loaded.`, missing: failure === 'rejected' || failure === 'forbidden' });
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, listKey, attempt]);

  const entry = FUNCTIONS.find(candidate => candidate.key === listKey);
  const area = entry ? areaByKey(entry.area) : undefined;
  if (!list || !list.recordHere || !valid || !area) return <Navigate to="/areas" replace />;
  if (entry && !canOpen(entry)) return <Navigate to="/areas" replace />;

  const noun1 = noun.charAt(0).toUpperCase() + noun.slice(1);
  return (
    <>
      <Band
        area={area}
        title={record.status === 'ready' ? title(record.value) : noun1}
        currentList={list.key}
        within={{ title: list.title, to: `/list/${list.key}` }}
        action={<a className="button button-quiet" href={`${list.legacyRecordPath}${id}`}>Edit in existing onCourse</a>}
      />
      <div className="page page-wide record">
        {record.status === 'loading' && <p className="muted" role="status">Loading…</p>}
        {record.status === 'error' && (
          <div className="banner" role="alert">
            {record.message}{' '}
            {record.missing
              ? <Link to={`/list/${list.key}`}>Back to {list.title}</Link>
              : <button type="button" className="link-button" onClick={() => setAttempt(count => count + 1)}>Try again</button>}
          </div>
        )}
        {record.status === 'ready' && (
          <OriginContext.Provider value={{ title: `${title(record.value)} (${noun})`, to: `/list/${list.key}/${id}` }}>
            {children(record.value, id, next => setRecord({ status: 'ready', value: next }))}
          </OriginContext.Provider>
        )}
      </div>
    </>
  );
};

export const Standing = ({ items }: { items: readonly { label: string; tone: string }[] }) => (
  <ul className="standing" aria-label="Status">
    {items.map(item => <li key={item.label} className={`mark mark-${item.tone}`}>{item.label}</li>)}
  </ul>
);
