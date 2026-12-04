import { Link } from 'react-router-dom';
import { AREAS, FUNCTIONS, functionsIn } from '../registry';
import { useSession } from '../session/SessionContext';
import { FunctionLink } from '../shell/FunctionLink';

export const AllAreasPage = () => {
  const { canOpen } = useSession();
  const visible = FUNCTIONS.filter(canOpen);
  return (
  <div className="page">
    <header>
      <p className="location">You are in: All areas</p>
      <h1>All areas</h1>
      <p className="muted">Every onCourse function available to you: {visible.length} of {FUNCTIONS.length}, in {AREAS.length} areas.</p>
    </header>
    <div className="card-grid">
      {AREAS.map(area => (
        <section key={area.key} className="card" aria-label={area.title}>
          <h2><Link to={`/area/${area.key}`} style={{ color: 'inherit', textDecoration: 'none' }}>{area.title}</Link></h2>
          <ul className="function-list">
            {functionsIn(area.key).filter(canOpen).map(entry => <li key={entry.key}><FunctionLink entry={entry} /></li>)}
          </ul>
        </section>
      ))}
      <section className="card" aria-label="Help">
        <h2>Help</h2>
        <ul className="function-list">
          {functionsIn('help').map(entry => <li key={entry.key}><FunctionLink entry={entry} /></li>)}
        </ul>
      </section>
    </div>
  </div>
);
};
