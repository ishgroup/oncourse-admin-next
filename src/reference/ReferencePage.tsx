import { Navigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/http';
import { withRetry } from '../api/retry';
import { RecordLink, usePart } from '../records/kit';
import { areaByKey, FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { Band } from '../shell/Band';
import { referenceByKey, type ReferenceColumn } from './definitions';

type Row = Record<string, unknown>;

const Cell = ({ column, row }: { column: ReferenceColumn; row: Row }) => {
  const value = column.value(row);
  if (typeof value === 'boolean') return <>{value ? 'Yes' : 'No'}</>;
  if (value === null || value === undefined || value === '') return <span className="quiet">Not set</span>;
  if (column.account && typeof value === 'number') return <RecordLink entity="Account" id={value}>Open the account</RecordLink>;
  return <>{String(value)}</>;
};

/** One reference table, read only: where you are, what it is for, its rows, and the way to the screen that edits it. */
export const ReferencePage = () => {
  const { key = '' } = useParams();
  const { canOpen } = useSession();
  const definition = referenceByKey(key);
  const entry = FUNCTIONS.find(candidate => candidate.key === key);
  const area = entry ? areaByKey(entry.area) : undefined;
  const part = usePart<Row[]>(signal => {
    const read = (path: string) => withRetry(() => apiRequest<unknown>(path, { signal }));
    if (definition?.load) return definition.load(read);
    return definition?.path ? read(definition.path) as Promise<Row[]> : Promise.resolve([]);
  }, `reference:${key}`);
  if (!definition || !entry || !area || !canOpen(entry)) return <Navigate to="/areas" replace />;

  const rows = part.status === 'ready' && Array.isArray(part.value) ? part.value : [];
  return (
    <>
      <Band area={area} title={entry.title} currentList={entry.key} action={<a className="button button-quiet" href={entry.legacyPath}>Edit in existing onCourse</a>} />
      <div className="page page-wide">
        <p className="lede">{definition.about}</p>
        {part.status === 'loading' && <p className="muted" role="status">Loading…</p>}
        {part.status === 'failed' && <div className="banner" role="alert">{entry.title} could not be loaded. Your role may not include it, or onCourse could not be reached.</div>}
        {part.status === 'ready' && rows.length === 0 && <p className="muted">{definition.empty}</p>}
        {rows.length > 0 && (
          <div className="roll reference-roll">
            <table className="roll-table">
              <caption className="visually-hidden">{entry.title}</caption>
              <thead><tr>{definition.columns.map(column => <th key={column.title} scope="col" className={column.figure ? 'figure' : undefined}>{column.title}</th>)}</tr></thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={String(row.id ?? index)}>
                    {definition.columns.map((column, place) => (
                      <td key={column.title} className={[column.figure ? 'figure' : '', place === 0 ? 'reference-name' : ''].filter(Boolean).join(' ') || undefined}><Cell column={column} row={row} /></td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && <p className="muted">{rows.length} {rows.length === 1 ? 'row' : 'rows'}. Shown here to read. Changes are made in the existing screen.</p>}
      </div>
    </>
  );
};
