import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLater, worthSearching } from '../useLater';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ExternalLink, Search } from 'lucide-react';
import { apiRequest } from '../../api/http';
import { getList } from '../../api/list';
import { withRetry } from '../../api/retry';
import { FUNCTIONS } from '../../registry';
import { useSession } from '../../session/SessionContext';
import { useMedia } from '../../shell/useMedia';
import { Badge, Button, Card, Chip, Chips, Panel, Primary, Progress, Row, SearchField, Section, Stats, System, Table } from '../../ui';
import { LISTS, recordAddress } from '../definitions';
import { question, type Item, type Spec } from './spec';
import './list.css';

const PAGE = 50;

type Loaded = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; items: Item[]; count: number | null };

/**
 * A list in the design system's shape, for the record type its spec describes. Read only: the server is asked for
 * the columns the spec names, and for how many match. A record opens beside the list on a wide screen.
 */
export const SystemListPage = ({ spec }: { spec: Spec }) => {
  const { canOpen } = useSession();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const wide = useMedia('(min-width: 1100px)');
  const list = LISTS.find(entry => entry.key === spec.key);
  const entry = FUNCTIONS.find(item => item.key === spec.key);
  const allowed = entry !== undefined && canOpen(entry);
  const typed = params.get('q') ?? '';
  const chip = spec.chips.find(item => item.key === params.get('c'));
  const offset = Math.max(0, Number(params.get('from') ?? 0) || 0);
  const openId = params.get('open');
  const now = useMemo(() => new Date(), []);
  const asked = question(chip?.filter(now), typed ? spec.typed(typed) : undefined);
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [box, setBox] = useState(typed);
  const paused = useLater(box);

  useEffect(() => {
    if (!allowed) return;
    const controller = new AbortController();
    setLoaded({ status: 'loading' });
    const query = new URLSearchParams({ entity: spec.entity, columns: spec.columns.join(','), pageSize: String(PAGE), offset: String(offset), sortings: spec.sort.by, ascending: String(spec.sort.ascending) });
    if (asked) query.set('search', asked);
    Promise.all([
      withRetry(() => apiRequest<{ rows?: { id: string; values: (string | null)[] }[] }>(`/list/plain?${query.toString()}`, { signal: controller.signal })),
      getList({ entity: spec.entity, filter: asked, pageSize: 1, offset: 0 }, controller.signal).then(answer => answer.filteredCount, () => null)
    ]).then(([answer, count]) => {
      if (controller.signal.aborted) return;
      const items = (answer.rows ?? []).map(row => spec.toItem(row.id, Object.fromEntries(spec.columns.map((column, index) => [column, row.values[index] ?? null])), now));
      setLoaded({ status: 'ready', items, count });
    }, () => { if (!controller.signal.aborted) setLoaded({ status: 'failed' }); });
    return () => controller.abort();
  }, [allowed, spec, asked, offset, now]);

  const address = (next: { q?: string; c?: string | null; from?: number; open?: string | null }) => {
    const q = next.q ?? typed, c = next.c === undefined ? chip?.key : next.c, from = next.from ?? offset, open = next.open === undefined ? openId : next.open;
    return Object.fromEntries(Object.entries({ q, c: c ?? '', from: from ? String(from) : '', open: open ?? '' }).filter(([, value]) => value));
  };
  const search = (event: FormEvent) => { event.preventDefault(); setParams(address({ q: box.trim(), from: 0, open: null })); };
  // Searching as you type: once typing pauses, the list narrows. The address is replaced, not added to, so Back
  // leaves the list in one step instead of stepping through every wording.
  useEffect(() => {
    const wanted = paused.trim();
    if (paused !== box || wanted === typed || (wanted !== '' && !worthSearching(wanted))) return;
    setParams(address({ q: wanted, from: 0, open: null }), { replace: true });
  }, [paused]);

  if (!list || !allowed) return <System className="slist"><Card className="slist-card"><p className="slist-empty">Your role does not open {spec.title.toLowerCase()}.</p></Card></System>;

  const items = loaded.status === 'ready' ? loaded.items : [];
  const opened = wide ? items.find(item => item.id === openId) : undefined;
  const open = (item: Item) => wide && list.recordHere ? setParams(address({ open: item.id })) : list.recordHere ? navigate(recordAddress(list, item.id)) : window.location.assign(recordAddress(list, item.id));
  const count = loaded.status === 'ready' ? loaded.count : null;
  const shownTo = offset + items.length;

  return (
    <System className={opened ? 'slist slist--open' : 'slist'}>
      <Card className="slist-card" label={spec.title}>
        <div className="slist-head">
          <h1 className="slist-title">{spec.title}{count !== null && <span className="slist-count">{count}</span>}</h1>
          <span className="slist-head-actions">
            <Link className="oc-btn" to={`/lists/${list.key}`}>All filters and columns</Link>
            <a className="oc-btn" href={list.legacyListPath}><ExternalLink className="oc-ic" aria-hidden="true" />Open in existing onCourse</a>
          </span>
        </div>
        <form className="slist-search" role="search" aria-label={`Search ${spec.title.toLowerCase()}`} onSubmit={search}>
          <SearchField label={spec.searchLabel} icon={Search} value={box} onChange={event => setBox(event.target.value)} placeholder={spec.searchLabel} />
          <Button type="submit">Search</Button>
        </form>
        {spec.chips.length > 0 && (
          <div className="slist-chips">
            <Chips label="Quick filters">
              <Chip on={!chip} onClick={() => setParams(address({ c: null, from: 0, open: null }))}>All</Chip>
              {spec.chips.map(item => <Chip key={item.key} on={chip?.key === item.key} onClick={() => setParams(address({ c: item.key, from: 0, open: null }))}>{item.title}</Chip>)}
            </Chips>
          </div>
        )}
        {loaded.status === 'loading' && <p className="slist-empty" role="status">Loading…</p>}
        {loaded.status === 'failed' && <p className="slist-empty">The list could not be loaded. Try again in a moment.</p>}
        {loaded.status === 'ready' && items.length === 0 && <p className="slist-empty">Nothing matches{chip ? ` “${chip.title}”` : ''}{typed ? ` for “${typed}”` : ''}.</p>}
        {items.length > 0 && (
          <div className="slist-table">
            <Table label={spec.title} head={[spec.one, 'Status', ...spec.head.map(column => column.title)]}>
              {items.map(item => (
                <Row key={item.id} selected={opened?.id === item.id} onOpen={() => open(item)}>
                  <td><Primary code={item.code} name={item.name} sub={item.sub} /></td>
                  <td><span className="slist-badges">{item.badges.map(badge => <Badge key={badge.text} kind={badge.kind}>{badge.text}</Badge>)}</span></td>
                  {spec.head.map(column => <td key={column.key} className={column.numeric ? 'oc-num' : undefined}>{column.key === 'enrolled' && item.progress ? <Progress value={item.progress.value} max={item.progress.max} /> : item.cells[column.key]}</td>)}
                </Row>
              ))}
            </Table>
          </div>
        )}
        {loaded.status === 'ready' && (offset > 0 || items.length === PAGE) && (
          <div className="slist-pager">
            <span className="oc-sub">Showing {offset + 1} to {shownTo}{count !== null ? ` of ${count}` : ''}</span>
            <span className="slist-pager-buttons">
              <Button disabled={offset === 0} onClick={() => setParams(address({ from: Math.max(0, offset - PAGE), open: null }))}>Previous</Button>
              <Button disabled={items.length < PAGE || (count !== null && shownTo >= count)} onClick={() => setParams(address({ from: offset + PAGE, open: null }))}>Next</Button>
            </span>
          </div>
        )}
      </Card>

      {opened && (
        <div className="slist-panel">
          <Panel code={opened.code} title={opened.name} badges={<span className="slist-badges">{opened.badges.map(badge => <Badge key={badge.text} kind={badge.kind}>{badge.text}</Badge>)}</span>} tabs={[{ key: 'overview', title: 'Overview' }]} tab="overview">
            {opened.stats && <Section><Stats items={opened.stats} /></Section>}
            {opened.facts.length > 0 && (
              <Section title="Details">
                <dl className="slist-facts">{opened.facts.map(fact => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>
              </Section>
            )}
            <Section>
              <div className="slist-actions">
                <Link className="oc-btn oc-btn--primary" to={recordAddress(list, opened.id)}>Open the full record</Link>
                <Button onClick={() => setParams(address({ open: null }))}>Close</Button>
              </div>
            </Section>
          </Panel>
        </div>
      )}
    </System>
  );
};
