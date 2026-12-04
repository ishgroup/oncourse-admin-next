import { Link } from 'react-router-dom';
import { LISTS } from '../lists/definitions';
import { AREAS, FUNCTIONS, functionsIn } from '../registry';
import { useSession } from '../session/SessionContext';

export const TodayPage = () => {
  const { canOpen, state } = useSession();
  const firstName = state.status === 'signed-in' ? state.user.firstName : '';
  const open = FUNCTIONS.filter(canOpen);
  const rebuilt = (areaKey: string) => LISTS.filter(list => open.some(entry => entry.key === list.key && entry.area === areaKey));

  return (
    <div className="page">
      <header>
        <p className="location">You are in: Today</p>
        <h1>{firstName ? `Good to see you, ${firstName}` : 'Today'}</h1>
        <p className="lede">
          This is the new onCourse, being built beside the one you know. Lists marked below already run here on live
          records. Everything else opens its existing screen, so nothing is out of reach.
        </p>
      </header>

      <section className="directory" aria-label="Areas">
        {AREAS.map(area => {
          const lists = rebuilt(area.key);
          const count = functionsIn(area.key).filter(canOpen).length;
          return (
            <article key={area.key} className="directory-row">
              <div>
                <h2><Link to={`/area/${area.key}`}>{area.title}</Link></h2>
                <p className="muted">{area.summary}</p>
              </div>
              <div>
                {lists.length > 0
                  ? <ul className="quick-links">{lists.map(list => <li key={list.key}><Link to={`/list/${list.key}`}>{list.title}</Link></li>)}</ul>
                  : <p className="muted">Existing screens only, for now.</p>}
              </div>
              <p className="directory-count">{count} {count === 1 ? 'function' : 'functions'}</p>
            </article>
          );
        })}
      </section>
    </div>
  );
};
