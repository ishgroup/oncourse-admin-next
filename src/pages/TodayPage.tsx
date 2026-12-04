import { Link } from 'react-router-dom';
import { AREAS, functionsIn } from '../registry';

export const TodayPage = () => (
  <div className="page">
    <header>
      <p className="location">You are in: Today</p>
      <h1>Today</h1>
    </header>
    <p className="banner">
      This is the foundation of the new onCourse client. No screens have been rebuilt yet: every function
      opens the existing screen. The decision queue arrives with the Enrolments slice.
    </p>
    <section className="card-grid" aria-label="Areas">
      {AREAS.map(area => (
        <Link key={area.key} to={`/area/${area.key}`} className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <h2>{area.title}</h2>
          <p className="muted">{area.summary}</p>
          <p className="muted" style={{ marginTop: 8 }}>{functionsIn(area.key).length} functions</p>
        </Link>
      ))}
    </section>
  </div>
);
