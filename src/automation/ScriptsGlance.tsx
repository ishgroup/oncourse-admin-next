import { Link } from 'react-router-dom';
import { apiRequest } from '../api/http';
import { usePart, When } from '../records/kit';

interface Recent { id: number; name: string; last: string; failed: boolean }
const SHOWN = 8;

/**
 * The scripts that ran most recently, as the server itself lists them: one request, the last ten scripts to
 * have run. Newest first.
 */
export const getRecentScripts = async (signal?: AbortSignal): Promise<Recent[]> => {
  const answer = await apiRequest<{ id?: number | null; name?: string | null; lastRuns?: { date?: string | null; status?: string | null }[] | null }[]>('/list/entity/script/statistic', { signal });
  return (Array.isArray(answer) ? answer : []).flatMap(script => {
    const runs = (script.lastRuns ?? []).filter(run => run.date && !Number.isNaN(new Date(run.date).getTime())).sort((a, b) => new Date(b.date ?? '').getTime() - new Date(a.date ?? '').getTime());
    const latest = runs[0];
    return typeof script.id === 'number' && latest?.date ? [{ id: script.id, name: script.name?.trim() || 'Script', last: latest.date, failed: /fail/i.test(latest.status ?? '') }] : [];
  }).sort((a, b) => new Date(b.last).getTime() - new Date(a.last).getTime());
};

/**
 * Scripts at a glance, for Today: what ran most recently and whether it worked, with the way to the full page.
 * A role that may not read automation is shown nothing at all, not an error.
 * Each name opens the script in existing onCourse, where an admin reads its log, fixes it or runs it again.
 */
export const ScriptsGlance = () => {
  const part = usePart(signal => getRecentScripts(signal), 'today:scripts');
  if (part.status !== 'ready') return null;
  const scripts = part.value.slice(0, SHOWN);
  const failed = scripts.filter(script => script.failed).length;
  return (
    <section className="today-block" aria-labelledby="today-scripts">
      <div className="today-block-head">
        <h2 id="today-scripts">Scheduled scripts, latest</h2>
        <Link to="/scheduled" aria-label="More: all scheduled activity">More</Link>
      </div>
      {scripts.length === 0 ? <p className="today-empty">No script has run recently.</p> : (
        <>
          <p className="today-empty">The last {scripts.length} to run. {failed === 0 ? 'All ran.' : `${failed} failed on ${failed === 1 ? 'its' : 'their'} last run.`}</p>
          <ul className="card scripts-glance">
            {scripts.map(script => (
              <li key={script.id}>
                <span className={script.failed ? 'mark mark-attention' : 'mark mark-success'}>{script.failed ? 'Failed' : 'Ran'}</span>
                <a className="scripts-glance-name" href={`/automation/script/${script.id}`} aria-label={script.failed ? `${script.name}, failed: open the script` : `${script.name}: open the script`}>{script.name}</a>
                <span className="muted scripts-glance-when"><When value={script.last} /></span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
};
