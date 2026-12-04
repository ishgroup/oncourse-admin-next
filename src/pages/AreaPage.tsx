import { Link, Navigate, useParams } from 'react-router-dom';
import { listForFunction } from '../lists/definitions';
import { areaByKey, functionsIn } from '../registry';
import { useSession } from '../session/SessionContext';
import { FunctionLink } from '../shell/FunctionLink';

export const AreaPage = () => {
  const { areaKey = '' } = useParams();
  const { canOpen } = useSession();
  const area = areaByKey(areaKey);
  if (!area) return <Navigate to="/areas" replace />;
  const entries = functionsIn(area.key).filter(canOpen);
  const here = entries.filter(entry => listForFunction(entry.key));
  const existing = entries.filter(entry => !listForFunction(entry.key));

  return (
    <div className="page">
      <header>
        <p className="location">You are in: <Link to="/areas">All areas</Link> / {area.title}</p>
        <h1>{area.title}</h1>
        <p className="lede">{area.summary}. {entries.length} functions available to you.</p>
      </header>
      {entries.length === 0 && <p className="muted">Your role does not include any functions in this area.</p>}
      {here.length > 0 && (
        <section className="card" aria-label="Lists in the new onCourse">
          <h2>In the new onCourse</h2>
          <ul className="function-list">
            {here.map(entry => <li key={entry.key}><FunctionLink entry={entry} /></li>)}
          </ul>
        </section>
      )}
      {existing.length > 0 && (
        <section className="card" aria-label={`${area.title} existing screens`}>
          <h2>Existing screens</h2>
          <ul className="function-list">
            {existing.map(entry => <li key={entry.key}><FunctionLink entry={entry} /></li>)}
          </ul>
        </section>
      )}
    </div>
  );
};
