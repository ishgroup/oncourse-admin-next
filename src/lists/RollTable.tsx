import { Fragment, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLinkState } from '../shell/origin';
import type { ListColumn, ListRow, Sorting } from '../api/list';
import { cellView, isFigure, linkColumn, shownColumns, sortState, valueIndexOf } from './rules';
import { TagMarks } from './TagMarks';
import { rowTagColours } from './tags';

interface Props {
  columns: readonly ListColumn[];
  rows: readonly ListRow[];
  /** Where a row's record opens. */
  recordHref: (id: string) => string;
  /** True when that address is a page of this client; otherwise it is an existing onCourse screen. */
  inApp?: boolean;
  /** The column to carry the link, when the caller knows which one names the record. Otherwise it is worked out. */
  linkAttribute?: string;
  /** The order the records are in, and what to do when a heading is clicked. Without both, headings are plain. */
  sort?: readonly Sorting[];
  onSort?: (attribute: string) => void;
  /** True while a new order is being fetched. */
  busy?: boolean;
  /** Values the page already states for every row. A column that holds nothing else is left out. */
  alreadySaid?: readonly string[];
  /** What unfolds under a row when asked: a short view of that record, read in place. */
  peek?: (id: string) => ReactNode;
  /** Tag names by colour, so each record's tag colours can be read in words. */
  tagNames?: ReadonlyMap<string, readonly string[]>;
  /** Opens a record beside the list instead of leaving it. A click with a modifier key still opens the full page. */
  onOpen?: (id: string) => void;
  /** The record open beside the list, marked in its row. */
  openId?: string | null;
}

/** Records set out as a roll: the columns the server names, values written for reading, one link per row. */
export const RollTable = ({ columns: allColumns, rows, recordHref, inApp = false, linkAttribute, sort, onSort, busy = false, alreadySaid = [], peek, tagNames, onOpen, openId }: Props) => {
  const tagIndex = valueIndexOf(allColumns, 'tagColors');
  const state = useLinkState();
  const [unfolded, setUnfolded] = useState<readonly string[]>([]);
  const toggle = (id: string) => setUnfolded(open => open.includes(id) ? open.filter(other => other !== id) : [...open, id]);
  const columns = shownColumns(allColumns).filter(column =>
    column.attribute === linkAttribute || alreadySaid.length === 0 || !rows.every(row => alreadySaid.includes(row.values[column.valueIndex] ?? '')));
  const named = linkAttribute ? columns.findIndex(column => column.attribute === linkAttribute) : -1;
  const linked = named === -1 ? linkColumn(columns, rows) : named;
  return (
    <div className="roll">
      <table className="roll-table">
        <thead>
          <tr>
            {peek && <th scope="col"><span className="visually-hidden">Details</span></th>}
            {columns.map(column => {
              const state = sortState(sort, column.attribute);
              const figure = isFigure(column) ? 'figure' : undefined;
              if (!onSort || !column.sortable) return <th key={column.attribute} scope="col" className={figure}>{column.title}</th>;
              return (
                <th key={column.attribute} scope="col" className={figure} aria-sort={state}>
                  <button type="button" className="sort-button" data-sort={state} disabled={busy} onClick={() => onSort(column.attribute)}>
                    {column.title}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <Fragment key={row.id}>
            <tr className={openId === row.id ? 'row-open' : undefined}>
              {peek && (
                <td className="short">
                  <button type="button" className="link-button" aria-expanded={unfolded.includes(row.id)} onClick={() => toggle(row.id)}>
                    {unfolded.includes(row.id) ? 'Hide details' : 'Show details'}
                  </button>
                </td>
              )}
              {columns.map((column, index) => {
                const view = cellView(row.values[column.valueIndex], column.type, column.title);
                const classes = [isFigure(column) ? 'figure' : '', view.quiet ? 'quiet' : '', view.detail ? 'when' : '', index !== linked && view.text.length <= 24 ? 'short' : '', index === linked ? 'link' : ''].filter(Boolean).join(' ');
                const text = view.text || 'Open';
                return (
                  <td key={column.attribute} className={classes || undefined}>
                    {index !== linked ? view.text : inApp ? <Link to={recordHref(row.id)} state={state} aria-current={openId === row.id ? 'true' : undefined} onClick={onOpen ? event => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); onOpen(row.id); } : undefined}>{text}</Link> : <a href={recordHref(row.id)}>{text}</a>}
                    {index === linked && tagIndex >= 0 && <TagMarks colours={rowTagColours(row.values[tagIndex])} names={tagNames} />}
                    {view.detail && <span className="detail">{view.detail}</span>}
                  </td>
                );
              })}
            </tr>
            {peek && unfolded.includes(row.id) && (
              <tr className="peek-row"><td colSpan={columns.length + 1}>{peek(row.id)}</td></tr>
            )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
};
