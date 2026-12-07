import { apiRequest } from '../api/http';
import { usePart, When } from '../records/kit';
import { areaByKey } from '../registry';
import { Band } from '../shell/Band';
import { gather } from '../timetable/rules';
import { needsLook, standing, toScriptRuns, type ScriptAnswer, type ScriptRuns } from './rules';

interface Loaded { scripts: ScriptRuns[]; unread: number; off: number }

/**
 * Every script the college has switched on, with when it last ran. First the list of scripts, then each one's
 * own record, which carries its trigger and its recent runs from the audit log. Read only.
 */
const load = async (signal: AbortSignal): Promise<Loaded> => {
  const answer = await apiRequest<{ rows?: { id: string; values: (string | null)[] }[] }>(`/list/plain?entity=Script&columns=name,automationStatus&search=${encodeURIComponent('automationStatus != Hidden')}&pageSize=1000&sortings=name&ascending=true`, { signal });
  const rows = answer.rows ?? [];
  const on = rows.filter(row => /^enabled$/i.test(row.values[1] ?? '')).map(row => Number(row.id));
  const read = await gather(on, id => apiRequest<ScriptAnswer>(`/list/entity/script/${id}`, { signal }));
  const scripts = on.flatMap(id => { const found = read[id]; return found ? toScriptRuns(found) ?? [] : []; });
  return { scripts, unread: on.length - scripts.length, off: rows.length - on.length };
};

const Dots = ({ script }: { script: ScriptRuns }) => script.runs.length === 0 ? null : (
  <span className="run-dots" role="img" aria-label={`Last ${script.runs.length} runs, newest first: ${script.runs.map(run => run.failed ? 'failed' : 'ran').join(', ')}`}>
    {script.runs.slice(0, 7).map((run, index) => <span key={index} className={run.failed ? 'run-dot run-dot-failed' : 'run-dot'} title={new Date(run.date).toLocaleString('en-AU')} />)}
  </span>
);

const Rows = ({ title, about, scripts, now, empty }: { title: string; about: string; scripts: ScriptRuns[]; now: Date; empty: string }) => (
  <section className="card record-section" aria-label={title}>
    <h2>{title}<span className="count"> {scripts.length}</span></h2>
    <p className="muted">{about}</p>
    {scripts.length === 0 ? <p className="muted">{empty}</p> : (
      <div className="roll">
        <table className="roll-table scheduled-table">
          <thead><tr><th scope="col">Script</th><th scope="col">Runs</th><th scope="col">Last run</th><th scope="col">Standing</th><th scope="col">Recent runs</th></tr></thead>
          <tbody>
            {scripts.map(script => {
              const state = standing(script, now);
              return (
                <tr key={script.id}>
                  <td className="link"><a href={`/automation/script/${script.id}`}>{script.name}</a>{script.does && <span className="detail quiet">{script.does}</span>}</td>
                  <td>{script.when}{script.custom && <span className="detail"><code>{script.custom}</code></span>}</td>
                  <td className="short">{script.runs[0] ? <When value={script.runs[0].date} /> : <span className="quiet">None recorded</span>}</td>
                  <td><span className={state.tone === 'plain' ? 'mark' : `mark mark-${state.tone}`}>{state.text}</span></td>
                  <td><Dots script={script} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}
  </section>
);

export const ScheduledPage = () => {
  const area = areaByKey('setup');
  const part = usePart(load, 'automation:scheduled');
  if (!area) return null;
  const band = <Band area={area} title="Scheduled activity" action={<a className="button button-quiet" href="/automation/scripts">Change scripts in existing onCourse</a>} />;
  if (part.status === 'loading') return <>{band}<div className="page"><p className="muted" role="status">Reading the scripts and their recent runs.</p></div></>;
  if (part.status === 'failed') return <>{band}<div className="page"><p className="banner" role="alert">The scripts could not be read. Your role may not include automation, or onCourse could not be reached.</p></div></>;

  const now = new Date();
  const { scripts, unread, off } = part.value;
  // Whatever needs a look comes first in its list.
  const ordered = (kind: ScriptRuns['kind']) => scripts.filter(script => script.kind === kind).sort((a, b) => Number(needsLook(b, now)) - Number(needsLook(a, now)) || a.name.localeCompare(b.name));
  const scheduled = ordered('schedule'), events = ordered('event'), demand = ordered('demand');
  const late = scripts.filter(script => needsLook(script, now));

  return (
    <>
      {band}
      <div className="page page-wide scheduled">
        <p className="lede">
          <strong>{scheduled.length}</strong> {scheduled.length === 1 ? 'script runs' : 'scripts run'} on a schedule and <strong>{events.length}</strong> when something happens.{' '}
          {late.length === 0 ? 'None needs a look.' : <><strong>{late.length}</strong> {late.length === 1 ? 'needs' : 'need'} a look: {late.slice(0, 4).map(script => script.name).join(', ')}{late.length > 4 ? ` and ${late.length - 4} more` : ''}.</>}
        </p>
        {unread > 0 && <p className="banner">{unread} {unread === 1 ? 'script' : 'scripts'} could not be read and {unread === 1 ? 'is' : 'are'} not shown.</p>}
        <Rows title="Runs on a schedule" about="Checked against how often each should run. A custom schedule is shown as written and is not judged late." scripts={scheduled} now={now} empty="No script is switched on to run on a schedule." />
        <Rows title="Runs when something happens" about="These run only when their event occurs, so a quiet one is not a fault." scripts={events} now={now} empty="No script is switched on to run on an event." />
        {demand.length > 0 && <Rows title="Run by hand" about="Switched on, and run only when someone chooses to." scripts={demand} now={now} empty="" />}
        <p className="note">Runs come from the audit log, which keeps the most recent few for each script. {off > 0 && `${off} more ${off === 1 ? 'script is' : 'scripts are'} installed and switched off. `}This page reads only; scripts are switched on, changed and run in existing onCourse.</p>
      </div>
    </>
  );
};
