import { Link, Navigate, useParams } from 'react-router-dom';
import { addressHere } from '../shell/here';
import { areaByKey, functionsIn } from '../registry';
import { useSession } from '../session/SessionContext';
import { Band } from '../shell/Band';
import { FunctionLink } from '../shell/FunctionLink';

export const AreaPage = () => {
  const { areaKey = '' } = useParams();
  const { canOpen } = useSession();
  const area = areaByKey(areaKey);
  if (!area) return <Navigate to="/areas" replace />;
  const entries = functionsIn(area.key).filter(canOpen);
  const here = entries.filter(entry => addressHere(entry.key));
  const existing = entries.filter(entry => !addressHere(entry.key));

  return (
    <>
      <Band area={area} title={area.title} places />
      <div className="page">
        <p className="lede">{area.summary}. {entries.length} functions available to you.</p>
        {entries.length === 0 && <p className="muted">Your role does not include any functions in this area.</p>}
        {here.length > 0 && (
          <section className="card" aria-label="Lists in the new onCourse">
            <h2>In the new onCourse</h2>
            <ul className="function-list">
              {here.map(entry => <li key={entry.key}><FunctionLink entry={entry} /></li>)}
            </ul>
          </section>
        )}
        {area.key === 'enrolments' && (
          <>
          <section className="card" aria-label="Front desk">
            <h2>Front desk</h2>
            <p className="muted">Enrol the person at the counter and record how they paid: cash, your own terminal, or to pay later.</p>
            <p><Link to="/desk">Open the front desk</Link></p>
          </section>
          <section className="card" aria-label="Price an enrolment">
            <h2>Price an enrolment</h2>
            <p className="muted">Work out what an enrolment would cost, and whether it would be accepted, without making it.</p>
            <p><Link to="/quote">Price an enrolment</Link></p>
          </section>
          </>
        )}
        {area.key === 'programs' && (
          <section className="card" aria-label="Roll classes into a new period">
            <h2>Roll classes into a new period</h2>
            <p className="muted">Take the classes that ran in one term or year and see them recast into the next, with anything that would need fixing. A preview: it creates nothing.</p>
            <p><Link to="/rollover">Open the rollover preview</Link></p>
          </section>
        )}
        {area.key === 'people' && (
          <section className="card" aria-label="Add a person">
            <h2>Add a person</h2>
            <p className="muted">Someone who is not in onCourse yet. It checks for an existing record first.</p>
            <p><Link to="/people/new">Add a person</Link></p>
          </section>
        )}
        {(area.key === 'setup' || area.key === 'reports') && (
          <section className="card" aria-label="Scheduled activity">
            <h2>Scheduled activity</h2>
            <p className="muted">Every script that is switched on, when it last ran, and any that failed or did not run when expected.</p>
            <p><Link to="/scheduled">Open scheduled activity</Link></p>
          </section>
        )}
        {area.key === 'setup' && (
          <section className="card" aria-label="Users">
            <h2>Users</h2>
            <p className="muted">See who can sign in to onCourse and add a new person with a role. onCourse emails them an invitation.</p>
            <p><Link to="/users">Open users</Link></p>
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
    </>
  );
};
