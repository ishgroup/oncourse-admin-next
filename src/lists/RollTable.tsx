import { Link } from 'react-router-dom';
import type { ListColumn, ListRow, Sorting } from '../api/list';
import { cellView, isFigure, linkColumn, shownColumns, sortState } from './rules';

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
}

/** Records set out as a roll: the columns the server names, values written for reading, one link per row. */
export const RollTable = ({ columns: allColumns, rows, recordHref, inApp = false, linkAttribute, sort, onSort, busy = false, alreadySaid = [] }: Props) => {
  const columns = shownColumns(allColumns).filter(column =>
    column.attribute === linkAttribute || alreadySaid.length === 0 || !rows.every(row => alreadySaid.includes(row.values[column.valueIndex] ?? '')));
  const named = linkAttribute ? columns.findIndex(column => column.attribute === linkAttribute) : -1;
  const linked = named === -1 ? linkColumn(columns, rows) : named;
  return (
    <div className="roll">
      <table className="roll-table">
        <thead>
          <tr>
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
            <tr key={row.id}>
              {columns.map((column, index) => {
                const view = cellView(row.values[column.valueIndex], column.type);
                const classes = [isFigure(column) ? 'figure' : '', view.quiet ? 'quiet' : '', view.detail ? 'when' : '', index !== linked && view.text.length <= 24 ? 'short' : '', index === linked ? 'link' : ''].filter(Boolean).join(' ');
                const text = view.text || 'Open';
                return (
                  <td key={column.attribute} className={classes || undefined}>
                    {index !== linked ? view.text : inApp ? <Link to={recordHref(row.id)}>{text}</Link> : <a href={recordHref(row.id)}>{text}</a>}
                    {view.detail && <span className="detail">{view.detail}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
