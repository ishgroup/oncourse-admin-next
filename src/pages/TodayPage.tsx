import { Link } from 'react-router-dom';
import { LISTS } from '../lists/definitions';
import { areaNumber, AREAS, FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';

const today = new Intl.DateTimeFormat('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });

export const TodayPage = () => {
  const { canOpen, state } = useSession();
  const firstName = state.status === 'signed-in' ? state.user.firstName : '';
  const open = FUNCTIONS.filter(canOpen);
  const listsIn = (areaKey: string) => LISTS.filter(list => open.some(entry => entry.key === list.key && entry.area === areaKey));

  return (
    <div className="page">
      <header>
        <p className="location">You are here: Today, {today.format(new Date())}</p>
        <h1>{firstName ? `Good to see you, ${firstName}` : 'Today'}</h1>
        <p className="lede">
          onCourse has nine areas, numbered and coloured the same way on every screen. Lists already run here on live
          records. Everything else opens its existing screen, so nothing is out of reach.
        </p>
      </header>

      <div className="today">
        <section className="board" aria-label="Areas">
          {AREAS.map(area => {
            const lists = listsIn(area.key).length;
            return (
              <Link key={area.key} to={`/area/${area.key}`} className="tile" data-area={area.key}>
                <span className="tile-top">
                  <span className="tile-number" aria-hidden="true">{areaNumber(area.key)}</span>
                  {lists > 0 && <span className="tile-badge">{lists} {lists === 1 ? 'list' : 'lists'} here</span>}
                </span>
                <span className="tile-name">{area.title}</span>
                <span className="tile-summary">{area.summary}</span>
              </Link>
            );
          })}
        </section>

        <section className="card today-side" aria-label="Lists in the new onCourse">
          <h2>Go straight to a list</h2>
          {AREAS.filter(area => listsIn(area.key).length > 0).map(area => (
            <div key={area.key} className="side-group">
              <span className="sign" data-area={area.key} data-number={areaNumber(area.key)} aria-hidden="true" />
              <ul className="quick-links" aria-label={area.title}>
                {listsIn(area.key).map(list => <li key={list.key}><Link to={`/list/${list.key}`}>{list.title}</Link></li>)}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};
