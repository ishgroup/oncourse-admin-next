import { Link, Navigate, useParams } from 'react-router-dom';
import { areaByKey, functionsIn } from '../registry';
import { useSession } from '../session/SessionContext';
import { FunctionLink } from '../shell/FunctionLink';

export const AreaPage = () => {
  const { areaKey = '' } = useParams();
  const { canOpen } = useSession();
  const area = areaByKey(areaKey);
  if (!area) return <Navigate to="/areas" replace />;
  const entries = functionsIn(area.key).filter(canOpen);

  return (
    <div className="page">
      <header>
        <p className="location">You are in: <Link to="/areas">All areas</Link> / {area.title}</p>
        <h1>{area.title}</h1>
        <p className="muted">{area.summary}. {entries.length} functions available to you, all opening the existing screens for now.</p>
      </header>
      <section className="card" aria-label={`${area.title} functions`}>
        {entries.length === 0 && <p className="muted">Your role does not include any functions in this area.</p>}
        <ul className="function-list">
          {entries.map(entry => <li key={entry.key}><FunctionLink entry={entry} /></li>)}
        </ul>
      </section>
    </div>
  );
};
