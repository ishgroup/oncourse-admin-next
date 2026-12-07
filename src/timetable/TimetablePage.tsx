import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { usePart } from '../records/kit';
import { areaByKey, FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { Band } from '../shell/Band';
import { byDay, fortnight, gaps, type TimetableSession } from './rules';
import { loadSessions, SessionTable, useSessionExtras } from './SessionTable';

export const TimetablePage = () => {
  const { canOpen } = useSession();
  const [offset, setOffset] = useState(0);
  const now = useMemo(() => new Date(), []);
  const range = useMemo(() => fortnight(now, offset), [now, offset]);
  const part = usePart<TimetableSession[]>(signal => loadSessions(range.from, range.to, signal), `timetable:${offset}`);
  const entry = FUNCTIONS.find(candidate => candidate.key === 'timetable');
  const area = entry ? areaByKey(entry.area) : undefined;
  if (!entry || !area || !canOpen(entry)) return <Navigate to="/areas" replace />;

  const shown = part.status === 'ready' ? part.value : undefined;
  const { classes, marks } = useSessionExtras(shown, now);

  const days = part.status === 'ready' ? byDay(part.value, now) : [];
  const missing = part.status === 'ready' ? gaps(part.value) : 0;
  const total = part.status === 'ready' ? part.value.length : 0;
  return (
    <>
      <Band area={area} title="Timetable" currentList="timetable" action={<a className="button button-quiet" href={entry.legacyPath}>Open in existing onCourse</a>} />
      <div className="page page-wide">
        <div className="timetable-bar">
          <h2 aria-live="polite">{range.label}</h2>
          <div className="form-actions">
            <button type="button" className="button button-quiet" onClick={() => setOffset(value => value - 1)}>Earlier</button>
            <button type="button" className="button button-quiet" onClick={() => setOffset(0)} disabled={offset === 0}>From today</button>
            <button type="button" className="button button-quiet" onClick={() => setOffset(value => value + 1)}>Later</button>
          </div>
        </div>
        {part.status === 'loading' && <p className="muted" role="status">Loading…</p>}
        {part.status === 'failed' && <div className="banner" role="alert">The timetable could not be loaded. Your role may not include it, or onCourse could not be reached.</div>}
        {part.status === 'ready' && total === 0 && <p className="muted">No sessions are timetabled in these two weeks.</p>}
        {missing > 0 && <p className="banner timetable-gaps">{missing} {missing === 1 ? 'session needs' : 'sessions need'} a room or a tutor in these two weeks.</p>}
        {days.map((day, index) => (
          <section key={day.key} className="card record-section" aria-label={day.heading}>
            <h2>{day.heading}{day.today && <span className="mark mark-success timetable-today">Today</span>}<span className="count"> {day.sessions.length} {day.sessions.length === 1 ? 'session' : 'sessions'}</span></h2>
            <SessionTable sessions={day.sessions} now={now} classes={classes} marks={marks} showHead={index === 0} />
          </section>
        ))}
        {total > 0 && <p className="muted">{total} {total === 1 ? 'session' : 'sessions'} in these two weeks. Times are shown in your own time zone.</p>}
      </div>
    </>
  );
};
