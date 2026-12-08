import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { ListColumn, ListRow } from '../api/list';
import { getClass } from '../api/classes';
import { classPlaces, classStanding } from '../records/classRules';
import { FillStrip } from '../records/FillStrip';
import { Standing, usePart } from '../records/kit';
import { useLinkState } from '../shell/origin';
import { cellView, linkColumn, shownColumns } from './rules';

interface Props {
  entity: string;
  columns: readonly ListColumn[];
  row: ListRow;
  /** The full record's own page. */
  href: string;
  onClose: () => void;
}

/** Where a class stands and how full it is: the two things its list row cannot say. */
const ClassStanding = ({ id }: { id: string }) => {
  const part = usePart(signal => getClass(id, signal), `panel-class:${id}`);
  if (part.status === 'loading') return <p className="muted" role="status">Loading…</p>;
  if (part.status === 'failed') return null;
  const places = classPlaces(part.value);
  return (
    <div className="record-panel-part">
      <Standing items={[...classStanding(part.value), ...(places.note ? [{ label: places.note.text, tone: places.note.tone }] : [])]} />
      <p className="fill-cell"><FillStrip enrolled={places.enrolled} maximum={places.maximum} minimum={places.minimum} cancelled={part.value.isCancelled} size="large" /><span className="fill-figure">{places.enrolled}{places.maximum === null ? ' enrolled' : ` of ${places.maximum}`}</span></p>
    </div>
  );
};

/**
 * A record beside its list (design system, List and record): what the list already says about it, how a class is
 * going, and the way to the full record. The list stays in view, so the person never loses their place. Nothing
 * here is new to fetch except a class's own details.
 */
export const RecordPanel = ({ entity, columns: allColumns, row, href, onClose }: Props) => {
  const state = useLinkState();
  const heading = useRef<HTMLHeadingElement>(null);
  const columns = shownColumns(allColumns);
  const linked = linkColumn(columns, [row]);
  const title = cellView(row.values[columns[linked]?.valueIndex ?? 0], columns[linked]?.type).text || 'Record';
  const facts = columns.flatMap((column, index) => {
    if (index === linked) return [];
    const view = cellView(row.values[column.valueIndex], column.type, column.title);
    return view.text ? [{ label: column.title, text: view.text, detail: view.detail }] : [];
  });

  useEffect(() => { heading.current?.focus(); }, [row.id]);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onClose]);

  return (
    <aside className="record-panel" aria-labelledby="record-panel-title">
      <div className="record-panel-head">
        <h2 id="record-panel-title" ref={heading} tabIndex={-1}>{title}</h2>
        <button type="button" className="button button-quiet" onClick={onClose}>Close<span className="visually-hidden"> {title}</span></button>
      </div>
      {entity === 'CourseClass' && <ClassStanding id={row.id} />}
      {facts.length > 0 && (
        <dl className="record-panel-facts">
          {facts.map(fact => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.text}{fact.detail && <span className="detail"> {fact.detail}</span>}</dd>
            </div>
          ))}
        </dl>
      )}

      <p className="record-panel-foot"><Link className="button" to={href} state={state}>Open the full record</Link></p>
    </aside>
  );
};
