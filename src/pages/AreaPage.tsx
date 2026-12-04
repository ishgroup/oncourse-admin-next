import { Link, Navigate, useParams } from 'react-router-dom';
import { areaByKey, functionsIn } from '../registry';
import { FunctionLink } from '../shell/FunctionLink';

export const AreaPage = () => {
  const { areaKey = '' } = useParams();
  const area = areaByKey(areaKey);
  if (!area) return <Navigate to="/areas" replace />;
  const entries = functionsIn(area.key);

  return (
    <div className="page">
      <header>
        <p className="location">You are in: <Link to="/areas">All areas</Link> / {area.title}</p>
        <h1>{area.title}</h1>
        <p className="muted">{area.summary}. {entries.length} functions, all opening the existing screens for now.</p>
      </header>
      <section className="card" aria-label={`${area.title} functions`}>
        <ul className="function-list">
          {entries.map(entry => <li key={entry.key}><FunctionLink entry={entry} /></li>)}
        </ul>
      </section>
    </div>
  );
};
