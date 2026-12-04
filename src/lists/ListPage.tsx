import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/http';
import { getList, type ListResponse } from '../api/list';
import { areaByKey, FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { Band } from '../shell/Band';
import { listByKey } from './definitions';
import { activeFilters, buildFilter, sameFilters } from './filters';
import { buildSearch, cellView, isFigure, linkColumn, pageSummary, shownColumns } from './rules';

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
  const filterParam = params.get('f');
  const groups = definition?.filterGroups ?? [];
  const starting = definition?.startingFilters ?? [];
  const active = activeFilters(filterParam, starting, groups);
  const filter = buildFilter(groups, active);

  useEffect(() => setDraft(typed), [typed, listKey]);

  useEffect(() => {
    if (!entity) return;
    const controller = new AbortController();
    setLoad({ status: 'loading' });
    getList({ entity, search, filter, pageSize: PAGE_SIZE, offset }, controller.signal)
      .then(data => setLoad({ status: 'ready', data }))
      .catch(error => { if (!controller.signal.aborted) setLoad({ status: 'error', message: messageFor(error) }); });
    return () => controller.abort();
  }, [entity, search, filter, offset, attempt]);

  if (!definition) return <Navigate to="/areas" replace />;

  const entry = FUNCTIONS.find(candidate => candidate.key === definition.key);
  if (entry && !canOpen(entry)) return <Navigate to="/areas" replace />;
  const area = entry ? areaByKey(entry.area) : undefined;

  // The address holds the search, the filters (only when they differ from the list's starting ones) and the page.
  const address = (next: { q?: string; filters?: readonly string[]; from?: number }) => {
    const q = next.q ?? typed;
    const filters = next.filters ?? active;
    return {
      ...(q ? { q } : {}),
      ...(sameFilters(filters, starting) ? {} : { f: filters.join(',') }),
      ...(next.from ? { from: String(next.from) } : {})
    };
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setParams(address({ q: draft.trim() }));
  };
  const goTo = (from: number) => setParams(address({ from }));
  const toggle = (name: string) => setParams(address({ filters: active.includes(name) ? active.filter(other => other !== name) : [...active, name] }));
  const filtersChanged = !sameFilters(active, starting);

  const data = load.status === 'ready' ? load.data : undefined;
  const columns = data ? shownColumns(data.columns) : [];
  const summary = data ? pageSummary(data) : undefined;
  const linked = data ? linkColumn(columns, data.rows) : 0;

  return (
    <>
      {area
        ? <Band area={area} title={definition.title} currentList={definition.key} action={<a className="button button-quiet" href={definition.legacyListPath}>Open in existing onCourse</a>} />
        : <header className="page"><h1>{definition.title}</h1></header>}
      <div className="list-body">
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
            {typed && <button type="button" className="button button-quiet" onClick={() => { setDraft(''); setParams(address({ q: '' })); }}>Clear</button>}
          </form>
        )}
        <p className="list-status" role="status">
          {load.status === 'loading' && 'Loading…'}
          {summary && (summary.total === 0
            ? (typed ? `Nothing matches “${typed}”.` : active.length > 0 ? 'Nothing matches these filters.' : 'There are no records yet.')
            : `Showing ${summary.from} to ${summary.to} of ${summary.total}${typed ? ` matching “${typed}”` : ''}.`)}
        </p>
      </div>

      <div className={groups.length > 0 ? 'list-layout' : undefined}>
        {groups.length > 0 && (
          <aside className="filters" aria-label="Filters">
            {groups.map(group => (
              <fieldset key={group.title}>
                <legend>{group.title}</legend>
                {group.filters.map(option => (
                  <label key={option.name} className="filter-option">
                    <input type="checkbox" checked={active.includes(option.name)} onChange={() => toggle(option.name)} />
                    <span>{option.name}</span>
                  </label>
                ))}
              </fieldset>
            ))}
            {filtersChanged && <button type="button" className="link-button" onClick={() => setParams(address({ filters: starting }))}>Back to the usual filters</button>}
            {active.length > 0 && <button type="button" className="link-button" onClick={() => setParams(address({ filters: [] }))}>Show everything</button>}
          </aside>
        )}
        <div className="list-main">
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
                        const classes = [isFigure(column) ? 'figure' : '', view.quiet ? 'quiet' : '', view.detail ? 'when' : '', index !== linked && view.text.length <= 24 ? 'short' : '', index === linked ? 'link' : ''].filter(Boolean).join(' ');
                        return (
                          <td key={column.attribute} className={classes || undefined}>
                            {index === linked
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
      </div>
      </div>
    </>
  );
};
