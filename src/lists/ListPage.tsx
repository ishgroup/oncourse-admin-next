import { useEffect, useState, type FormEvent } from 'react';
import { useLater, worthSearching } from './useLater';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/http';
import { getList, saveLayout, type ListResponse } from '../api/list';
import { areaByKey, FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { Band } from '../shell/Band';
import { listByKey, recordAddress } from './definitions';
import { activeFilters, buildFilter, sameFilters } from './filters';
import { chipsFor, chosenChip } from './chips';
import { RecordPanel } from './RecordPanel';
import { RollTable } from './RollTable';
import { useMedia } from '../shell/useMedia';
import { buildSearch, layoutWithSort, nextSort, pageSummary } from './rules';
import { getSavedFilters, getTags, namesByColour, safeColour, savedFilterGroup, tagGroupsFor, tagRoots, tagsBelow, tickedNames, tickedTags, type SavedFilter, type Tag } from './tags';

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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [sorting, setSorting] = useState<'idle' | 'saving' | 'failed'>('idle');
  // On a wide screen a record opens beside the list, and the address says which, so it can be shared.
  const wide = useMedia('(min-width: 1100px)');
  const openId = params.get('open');
  const { canOpen } = useSession();
  // The college's own tags and saved filters for this record type. Either may be refused for a role; then the
  // list simply goes without them.
  const [tags, setTags] = useState<readonly Tag[]>([]);
  const [saved, setSaved] = useState<readonly SavedFilter[]>([]);

  const entity = definition?.entity;
  const search = definition ? buildSearch(typed, definition.searchAttributes) : undefined;
  const filterParam = params.get('f');
  const builtIn = definition?.filterGroups ?? [];
  const savedGroup = savedFilterGroup(saved, builtIn);
  const groups = savedGroup ? [...builtIn, savedGroup] : builtIn;
  const starting = definition?.startingFilters ?? [];
  const chips = chipsFor(entity);
  const chip = chosenChip(entity, params.get('c'));
  // While a quick filter is chosen the boxes below stand aside, so none shows as ticked.
  const active = chip ? [] : activeFilters(filterParam, starting, groups);
  // A quick filter, when one is chosen, asks its own question in place of the filters below it.
  const filter = chip ? chip.filter(new Date()) : buildFilter(groups, active);
  const roots = tagRoots(tags);
  const ticked = tickedTags(params.get('t'), tags);
  const tagGroups = tagGroupsFor(tags, ticked);
  const tagKey = tagGroups.map(group => group.tagIds.join('.')).join('|');
  const narrowedBy = [...(chip ? [chip.title] : active), ...tickedNames(tags, ticked)];

  useEffect(() => {
    if (!entity) return;
    const controller = new AbortController();
    setTags([]);
    setSaved([]);
    getTags(entity, controller.signal).then(setTags).catch(() => undefined);
    getSavedFilters(entity, controller.signal).then(setSaved).catch(() => undefined);
    return () => controller.abort();
  }, [entity]);

  useEffect(() => setDraft(typed), [typed, listKey]);

  useEffect(() => {
    if (!entity) return;
    const controller = new AbortController();
    setLoad({ status: 'loading' });
    getList({ entity, search, filter, tagGroups, pageSize: PAGE_SIZE, offset }, controller.signal)
      .then(data => setLoad({ status: 'ready', data }))
      .catch(error => { if (!controller.signal.aborted) setLoad({ status: 'error', message: messageFor(error) }); });
    return () => controller.abort();
    // tagGroups is rebuilt on every render; tagKey says when it has really changed.
  }, [entity, search, filter, tagKey, offset, attempt]);

  if (!definition) return <Navigate to="/areas" replace />;

  const entry = FUNCTIONS.find(candidate => candidate.key === definition.key);
  if (entry && !canOpen(entry)) return <Navigate to="/areas" replace />;
  const area = entry ? areaByKey(entry.area) : undefined;

  // The address holds the search, the filters (only when they differ from the list's starting ones) and the page.
  const address = (next: { q?: string; filters?: readonly string[]; tags?: readonly number[]; from?: number; chip?: string | null }) => {
    const q = next.q ?? typed;
    const filters = next.filters ?? active;
    const tagIds = next.tags ?? ticked;
    return {
      ...(q ? { q } : {}),
      ...(sameFilters(filters, starting) ? {} : { f: filters.join(',') }),
      ...(tagIds.length > 0 ? { t: tagIds.join(',') } : {}),
      ...((next.chip === undefined ? chip?.key : next.chip) ? { c: next.chip ?? chip?.key } : {}),
      ...(next.from ? { from: String(next.from) } : {})
    };
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setParams(address({ q: draft.trim() }));
  };
  // Searching as you type, once typing pauses. The address is replaced so Back leaves the list in one step.
  const paused = useLater(draft);
  useEffect(() => {
    const wanted = paused.trim();
    if (paused !== draft || wanted === typed || (wanted !== '' && !worthSearching(wanted))) return;
    setParams(address({ q: wanted }), { replace: true });
  }, [paused]);
  const goTo = (from: number) => setParams(address({ from }));
  const toggle = (name: string) => setParams(address({ chip: null, filters: active.includes(name) ? active.filter(other => other !== name) : [...active, name] }));
  const toggleTag = (id: number) => setParams(address({ tags: ticked.includes(id) ? ticked.filter(other => other !== id) : [...ticked, id] }));
  const filtersChanged = !sameFilters(active, starting) || ticked.length > 0 || chip !== undefined;
  // Choosing a quick filter sets the boxes below aside; ticking a box sets the quick filter aside. "All" clears both.
  const choose = (key: string | null) => setParams(key ? address({ filters: [], chip: key, from: 0 }) : address({ filters: [], tags: [], chip: null, from: 0 }));
  const everything = () => setParams(address({ filters: [], tags: [], chip: null }));
  const tagNames = namesByColour(tags);
  const hasPanel = groups.length > 0 || roots.length > 0;

  // The list service sorts by the person's saved layout, so a click on a heading saves the new order to it
  // (their own preference, shared with the existing client) and then asks for the list again from the top.
  const sortBy = async (attribute: string) => {
    if (load.status !== 'ready' || !entity) return;
    const column = load.data.columns.find(candidate => candidate.attribute === attribute);
    if (!column) return;
    setSorting('saving');
    try {
      await saveLayout(entity, layoutWithSort(load.data, nextSort(load.data.sort, column)));
      setSorting('idle');
      if (offset > 0) setParams(address({ from: 0 }));
      else setAttempt(count => count + 1);
    } catch {
      setSorting('failed');
    }
  };

  // On a phone the filters fold away so the records come first. On a wide screen they are always shown.
  const data = load.status === 'ready' ? load.data : undefined;
  const summary = data ? pageSummary(data, PAGE_SIZE) : undefined;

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
            ? (typed ? `Nothing matches “${typed}”.` : narrowedBy.length > 0 ? `Nothing matches the ${narrowedBy.length === 1 ? 'filter that is' : 'filters that are'} on: ${narrowedBy.join(', ')}.` : 'There are no records yet.')
            : `Showing ${summary.from} to ${summary.to}${summary.total === undefined ? '' : ` of ${summary.total}`}${typed ? ` matching “${typed}”` : ''}.`)}
          {summary?.total === 0 && !typed && narrowedBy.length > 0 && <> <button type="button" className="link-button" onClick={everything}>Show everything</button></>}
        </p>
      </div>

      {chips.length > 0 && (
        <div className="chips" role="group" aria-label="Quick filters">
          <button type="button" className="chip" aria-pressed={!chip && active.length === 0 && ticked.length === 0} onClick={() => choose(null)}>All</button>
          {chips.map(item => (
            <button key={item.key} type="button" className="chip" aria-pressed={chip?.key === item.key} onClick={() => choose(item.key)}>{item.title}</button>
          ))}
        </div>
      )}

      <div className={hasPanel ? `list-layout${wide && definition.recordHere && openId ? ' record-open' : ''}` : undefined}>
        {hasPanel && (
          <aside className="filters" aria-label="Filters">
            <button type="button" className="filters-toggle" aria-expanded={filtersOpen} aria-controls="list-filters" onClick={() => setFiltersOpen(open => !open)}>
              {filtersOpen ? 'Hide filters' : `More filters${narrowedBy.length > 0 ? ` (${narrowedBy.length} on)` : ''}`}
            </button>
            <div className="filters-body" id="list-filters" data-open={filtersOpen}>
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
            {roots.map(root => (
              <fieldset key={`tag-${root.id}`} className="tag-group">
                <legend>{root.name}</legend>
                {tagsBelow(root).map(({ tag, depth }) => {
                  const colour = safeColour(tag.color);
                  return (
                    <label key={tag.id} className="filter-option" style={depth > 1 ? { paddingLeft: `${(depth - 1) * 16}px` } : undefined}>
                      <input type="checkbox" checked={ticked.includes(tag.id)} onChange={() => toggleTag(tag.id)} />
                      {colour && <span className="tag-mark" style={{ background: colour }} aria-hidden="true" />}
                      <span>{tag.name}</span>
                    </label>
                  );
                })}
              </fieldset>
            ))}
            {filtersChanged && starting.length > 0 && <button type="button" className="link-button" onClick={() => setParams(address({ filters: starting, tags: [], chip: null }))}>Back to the usual filters</button>}
            {narrowedBy.length > 0 && <button type="button" className="link-button" onClick={everything}>Show everything</button>}
            </div>
          </aside>
        )}
        <div className="list-main">
          {load.status === 'error' && (
            <div className="banner" role="alert">
              {load.message}{' '}
              <button type="button" className="link-button" onClick={() => setAttempt(value => value + 1)}>Try again</button>
            </div>
          )}

          {sorting === 'failed' && <div className="banner" role="alert">The order could not be changed. The list is still in its previous order.</div>}

          {data && data.rows.length > 0 && (() => {
            const beside = wide && definition.recordHere;
            const opened = beside && openId ? data.rows.find(row => row.id === openId) : undefined;
            const table = <RollTable columns={data.columns} rows={data.rows} recordHref={id => recordAddress(definition, id)} inApp={definition.recordHere} sort={data.sort} onSort={attribute => { void sortBy(attribute); }} busy={sorting === 'saving'} tagNames={tagNames}
              onOpen={beside ? id => setParams({ ...address({ from: offset }), open: id }) : undefined} openId={opened?.id ?? null} />;
            // One wrapper either way, so opening a record never rebuilds the list beside it.
            return (
              <div className={opened ? 'list-with-panel' : 'list-table'}>
                {table}
                {opened && <RecordPanel key={opened.id} entity={definition.entity} columns={data.columns} row={opened} href={recordAddress(definition, opened.id)} onClose={() => setParams(address({ from: offset }))} />}
              </div>
            );
          })()}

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
