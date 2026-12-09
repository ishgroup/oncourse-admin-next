import { ExternalLink } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/http';
import { usePart, When } from '../records/kit';
import { useMedia } from '../shell/useMedia';
import { gather } from '../timetable/rules';
import { Badge, Button, Card, Chip, Chips, Panel, Primary, Row, Runs, Section, Stats, System, Table } from '../ui';
import { chosen, needsLook, scriptBadge, SCRIPT_CHIPS, toScriptRuns, type Entry, type ScriptAnswer, type ScriptChip, type ScriptRuns } from './rules';
import '../lists/system/list.css';
import './automation.css';

interface Loaded { entries: Entry[]; unread: number }

/**
 * Every script the college has installed. Those switched on are each read for their trigger and recent runs, which
 * come from the audit log; those switched off are listed by name. Read only: nothing here switches, changes or runs one.
 */
const load = async (signal: AbortSignal): Promise<Loaded> => {
  const answer = await apiRequest<{ rows?: { id: string; values: (string | null)[] }[] }>(`/list/plain?entity=Script&columns=name,automationStatus&search=${encodeURIComponent('automationStatus != Hidden')}&pageSize=1000&sortings=name&ascending=true`, { signal });
  const rows = answer.rows ?? [];
  const on = rows.filter(row => /^enabled$/i.test(row.values[1] ?? '')).map(row => Number(row.id));
  const off: Entry[] = rows.filter(row => /disabled/i.test(row.values[1] ?? '')).map(row => ({ id: Number(row.id), name: row.values[0]?.trim() || 'Script', on: false }));
  const read = await gather(on, id => apiRequest<ScriptAnswer>(`/list/entity/script/${id}`, { signal }));
  const scripts = on.flatMap(id => { const found = read[id]; return found ? toScriptRuns(found) ?? [] : []; });
  return { entries: [...scripts.map((script): Entry => ({ id: script.id, name: script.name, on: true, script })), ...off], unread: on.length - scripts.length };
};

const when = (date: string) => new Date(date).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
/** The server keeps runs newest first; the bars read left to right, oldest to newest. */
const bars = (script: ScriptRuns) => [...script.runs].reverse().map(run => ({ failed: run.failed, when: when(run.date) }));
const legacy = (id: number) => `/automation/script/${id}`;
const KIND: Readonly<Record<ScriptRuns['kind'], string>> = { schedule: 'On a schedule', event: 'When something happens', demand: 'Run by hand' };

const Detail = ({ entry, now, onClose }: { entry: Entry; now: Date; onClose: () => void }) => {
  const actions = (
    <Section>
      <div className="slist-actions">
        <a className="oc-btn oc-btn--primary" href={legacy(entry.id)}><ExternalLink className="oc-ic" aria-hidden="true" />Change in existing onCourse</a>
        <Button onClick={onClose}>Close</Button>
      </div>
    </Section>
  );
  if (!entry.on) return (
    <Panel title={entry.name} badges={<span className="slist-badges"><Badge kind="off">Disabled</Badge></span>}>
      <Section><p className="autom-panel-line">Installed and switched off, so it does not run. Scripts are switched on in existing onCourse.</p></Section>
      {actions}
    </Panel>
  );
  const { script } = entry;
  const badge = scriptBadge(script, now);
  const failures = script.runs.filter(run => run.failed).length;
  return (
    <Panel title={script.name} badges={<span className="slist-badges"><Badge kind={badge.kind}>{badge.text}</Badge></span>}>
      <Section><Stats items={[{ value: script.runs.length, label: 'Recent runs' }, { value: failures, label: 'Failures' }, { value: script.runs[0] ? when(script.runs[0].date) : 'None', label: 'Last run' }]} /></Section>
      <Section title="How it runs">
        <dl className="slist-facts">
          <div><dt>Runs</dt><dd>{KIND[script.kind]}</dd></div>
          <div><dt>When</dt><dd>{script.when}</dd></div>
          {script.custom && <div><dt>Schedule as written</dt><dd><code>{script.custom}</code></dd></div>}
          {script.does && <div><dt>What it does</dt><dd>{script.does}</dd></div>}
        </dl>
      </Section>
      <Section title="Recent runs">
        {script.runs.length === 0 ? <p className="autom-panel-line">No run is recorded in the audit log.</p> : (
          <ul className="autom-runs">
            {script.runs.map((run, index) => <li key={index}><span><When value={run.date} /></span>{run.failed ? <Badge kind="bad">Failed</Badge> : <Badge kind="ok">Ran</Badge>}</li>)}
          </ul>
        )}
      </Section>
      {actions}
    </Panel>
  );
};

/** Automation in the design system's list shape: scripts, how each stands, and its recent runs as bars. */
export const ScheduledPage = () => {
  const part = usePart(load, 'automation:scheduled');
  const [params, setParams] = useSearchParams();
  const wide = useMedia('(min-width: 1100px)');
  const chip = SCRIPT_CHIPS.find(item => item.key === params.get('c'))?.key;
  const openId = Number(params.get('open')) || undefined;
  const go = (next: { c?: ScriptChip | null; open?: number | null }) => {
    const c = next.c === undefined ? chip : next.c, open = next.open === undefined ? openId : next.open;
    setParams(Object.fromEntries(Object.entries({ c: c ?? '', open: open ? String(open) : '' }).filter(([, value]) => value)));
  };

  if (part.status === 'failed') return (
    <System className="slist"><Card className="slist-card" label="Automation"><p className="slist-empty" role="alert">The scripts could not be read. Your role may not include automation, or onCourse could not be reached.</p></Card></System>
  );

  const now = new Date();
  const entries = part.status === 'ready' ? part.value.entries : [];
  const shown = chosen(entries, chip, now);
  const opened = entries.find(entry => entry.id === openId);
  const switchedOn = entries.filter(entry => entry.on).length;
  const counts: Readonly<Record<ScriptChip, number>> = { attention: entries.filter(entry => entry.on && needsLook(entry.script, now)).length, disabled: entries.filter(entry => !entry.on).length };

  return (
    <System className={opened && wide ? 'slist slist--open' : 'slist'}>
      <Card className="slist-card" label="Automation">
        <div className="slist-head">
          <h1 className="slist-title">Automation{part.status === 'ready' && <span className="slist-count">{switchedOn} on</span>}</h1>
          <span className="slist-head-actions"><a className="oc-btn" href="/automation/scripts"><ExternalLink className="oc-ic" aria-hidden="true" />Change scripts in existing onCourse</a></span>
        </div>
        <div className="slist-chips">
          <Chips label="Quick filters">
            <Chip on={!chip} onClick={() => go({ c: null, open: null })}>All</Chip>
            {SCRIPT_CHIPS.map(item => <Chip key={item.key} on={chip === item.key} onClick={() => go({ c: item.key, open: null })}>{item.title}{part.status === 'ready' ? ` (${counts[item.key]})` : ''}</Chip>)}
          </Chips>
        </div>
        {part.status === 'loading' && <p className="slist-empty" role="status">Reading the scripts and their recent runs.</p>}
        {part.status === 'ready' && part.value.unread > 0 && <p className="slist-empty" role="status">{part.value.unread} {part.value.unread === 1 ? 'script' : 'scripts'} could not be read and {part.value.unread === 1 ? 'is' : 'are'} not shown.</p>}
        {part.status === 'ready' && shown.length === 0 && <p className="slist-empty">{chip === 'attention' ? 'No script needs attention.' : chip === 'disabled' ? 'No script is switched off.' : 'No script is installed.'}</p>}
        {shown.length > 0 && (
          <div className="slist-table">
            <Table label="Scripts" head={['Script', 'Status', 'Last run', 'Recent runs']}>
              {shown.map(entry => {
                const badge = entry.on ? scriptBadge(entry.script, now) : { kind: 'off' as const, text: 'Disabled' };
                return (
                  <Row key={entry.id} selected={opened?.id === entry.id} onOpen={() => go({ open: entry.id })}>
                    <td><Primary name={entry.name} sub={entry.on ? entry.script.when : 'Switched off'} /></td>
                    <td><Badge kind={badge.kind}>{badge.text}</Badge></td>
                    <td>{entry.on && entry.script.runs[0] ? <When value={entry.script.runs[0].date} /> : <span className="oc-sub">None recorded</span>}</td>
                    <td>{entry.on && <Runs runs={bars(entry.script)} />}</td>
                  </Row>
                );
              })}
            </Table>
          </div>
        )}
        <p className="autom-note">Runs come from the audit log, which keeps the last seven for each script. A custom schedule is not judged late, and a script that runs on an event is not late for being quiet. This page reads only.</p>
      </Card>
      {opened && <div className="slist-panel"><Detail entry={opened} now={now} onClose={() => go({ open: null })} /></div>}
    </System>
  );
};
