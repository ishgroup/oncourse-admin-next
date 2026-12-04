import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/http';
import { getList, type ListResponse } from '../api/list';
import { areaByKey, FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { listByKey } from './definitions';
import { buildSearch, cellView, isFigure, pageSummary, shownColumns } from './rules';

const PAGE_SIZE = 50;

type Load =
  | { status: 'loading' }
  | { status: 'ready'; data: ListResponse }
  | { status: 'error'; message: string };

const messageFor = (error: unknown): string => {
  if (error instanceof ApiError) {
    if (error.failure === 'forbidden') return 'Your role does not allow this list.';
    if (error.failure === 'rejected') return 'onCourse did not understand that search. Try simpler words.';
    if (error.failure === 'signed-out') return 'You have been signed out. Sign in to onCourse again, then reload this page.';
  }
  return 'The list could not be loaded.';
};

export const ListPage = () => {
  const { listKey = '' } = useParams();
  const definition = listByKey(listKey);
  const [params, setParams] = useSearchParams();
  const typed = params.get('q') ?? '';
  const offset = Math.max(0, Number(params.get('from') ?? 0) || 0);
  const [draft, setDraft] = useState(typed);
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const { canOpen } = useSession();

  const entity = definition?.entity;
  const search = definition ? buildSearch(typed, definition.searchAttributes) : undefined;

  useEffect(() => setDraft(typed), [typed, listKey]);

  useEffect(() => {
    if (!entity) return;
    const controller = new AbortController();
    setLoad({ status: 'loading' });
    getList({ entity, search, pageSize: PAGE_SIZE, offset }, controller.signal)
      .then(data => setLoad({ status: 'ready', data }))
      .catch(error => { if (!controller.signal.aborted) setLoad({ status: 'error', message: messageFor(error) }); });
    return () => controller.abort();
  }, [entity, search, offset, attempt]);

  if (!definition) return <Navigate to="/areas" replace />;

  const entry = FUNCTIONS.find(candidate => candidate.key === definition.key);
  if (entry && !canOpen(entry)) return <Navigate to="/areas" replace />;
  const area = entry ? areaByKey(entry.area) : undefined;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setParams(draft.trim() ? { q: draft.trim() } : {});
  };
  const goTo = (from: number) => setParams({ ...(typed ? { q: typed } : {}), ...(from > 0 ? { from: String(from) } : {}) });

  const data = load.status === 'ready' ? load.data : undefined;
  const columns = data ? shownColumns(data.columns) : [];
  const summary = data ? pageSummary(data) : undefined;

  return (
    <div className="page page-wide">
      <header className="page-header">
        <div>
          <p className="location">
            You are in: {area ? <><Link to={`/area/${area.key}`}>{area.title}</Link> / </> : null}{definition.title}
          </p>
          <h1>{definition.title}</h1>
        </div>
        <a className="button button-quiet" href={definition.legacyListPath}>Open in existing onCourse</a>
      </header>

      <div className="list-bar">
        {definition.searchAttributes.length > 0 && (
          <form className="list-search" role="search" onSubmit={submit}>
            <input
              type="search"
              aria-label={definition.searchHint}
              placeholder={definition.searchHint}
              value={draft}
              onChange={event => setDraft(event.target.value)}
            />
            <button type="submit" className="button">Search</button>
            {typed && <button type="button" className="button button-quiet" onClick={() => setParams({})}>Clear</button>}
          </form>
        )}
        <p className="list-status" role="status">
          {load.status === 'loading' && 'Loading…'}
          {summary && (summary.total === 0
            ? (typed ? `Nothing matches “${typed}”.` : 'There are no records yet.')
            : `Showing ${summary.from} to ${summary.to} of ${summary.total}${typed ? ` matching “${typed}”` : ''}.`)}
        </p>
      </div>

      {load.status === 'error' && (
        <div className="banner" role="alert">
          {load.message}{' '}
          <button type="button" className="link-button" onClick={() => setAttempt(value => value + 1)}>Try again</button>
        </div>
      )}

      {data && data.rows.length > 0 && (
        <div className="roll">
          <table className="roll-table">
            <thead>
              <tr>{columns.map(column => <th key={column.attribute} scope="col" className={isFigure(column) ? 'figure' : undefined}>{column.title}</th>)}</tr>
            </thead>
            <tbody>
              {data.rows.map(row => (
                <tr key={row.id}>
                  {columns.map((column, index) => {
                    const view = cellView(row.values[column.valueIndex], column.type);
                    const classes = [isFigure(column) ? 'figure' : '', view.quiet ? 'quiet' : '', view.detail ? 'when' : '', index > 0 && view.text.length <= 24 ? 'short' : ''].filter(Boolean).join(' ');
                    return (
                      <td key={column.attribute} className={classes || undefined}>
                        {index === 0
                          ? <a href={`${definition.legacyRecordPath}${encodeURIComponent(row.id)}`}>{view.text || 'Open'}</a>
                          : view.text}
                        {view.detail && <span className="detail">{view.detail}</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {summary && (summary.hasPrevious || summary.hasNext) && (
        <nav className="pager" aria-label="Pages">
          <button type="button" className="button button-quiet" disabled={!summary.hasPrevious} onClick={() => goTo(Math.max(0, offset - PAGE_SIZE))}>Previous</button>
          <button type="button" className="button button-quiet" disabled={!summary.hasNext} onClick={() => goTo(offset + PAGE_SIZE)}>Next</button>
        </nav>
      )}
    </div>
  );
};
