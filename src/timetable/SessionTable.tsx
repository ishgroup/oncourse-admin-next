import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getClass, getClassAttendance, type ClassRecord, type StudentAttendance } from '../api/classes';
import { apiRequest } from '../api/http';
import { withRetry } from '../api/retry';
import { classPlaces } from '../records/classRules';
import { FillStrip } from '../records/FillStrip';
import { RecordLink } from '../records/kit';
import { gather, inGroups, nowCue, rollState, timeRange, whereHeld, type Cue, type TimetableSession } from './rules';

/**
 * Sessions across every class between two moments, read only. The server is asked twice, as the existing timetable
 * asks it: first which sessions fall in the period, then for the detail of those sessions.
 */
export const loadSessions = async (from: Date, to: Date, signal: AbortSignal): Promise<TimetableSession[]> => {
  const found = await withRetry(() => apiRequest<{ id: number }[]>('/timetable/session', { method: 'POST', body: { from: from.toISOString(), to: to.toISOString() }, signal }));
  const ids = found.map(item => item.id).filter(id => Number.isInteger(id));
  const parts = await Promise.all(inGroups(ids, 40).map(group => withRetry(() => apiRequest<TimetableSession[]>(`/timetable/session?ids=${group.join(',')}`, { signal }))));
  return parts.flat();
};


/**
 * How full each class is, and the marks of classes with a session already started. Asked for after the
 * sessions are on screen; a class whose answer does not come simply shows nothing in that place.
 */
export const useSessionExtras = (shown: readonly TimetableSession[] | undefined, now: Date) => {
  const [classes, setClasses] = useState<Record<number, ClassRecord>>({});
  const [marks, setMarks] = useState<Record<number, StudentAttendance[]>>({});
  useEffect(() => {
    if (!shown) return;
    const controller = new AbortController();
    const ids = (list: readonly TimetableSession[]) => [...new Set(list.flatMap(session => session.classId === null ? [] : [session.classId]))];
    const started = shown.filter(session => new Date(session.start) <= now);
    void gather(ids(shown), id => getClass(String(id), controller.signal)).then(found => { if (!controller.signal.aborted) setClasses(found); });
    void gather(ids(started), id => getClassAttendance(String(id), controller.signal)).then(found => { if (!controller.signal.aborted) setMarks(found); });
    return () => controller.abort();
  }, [shown, now]);
  return { classes, marks };
};

const CueMark = ({ cue }: { cue: Cue | undefined }) => cue ? <span className={cue.tone === 'plain' ? 'mark' : `mark mark-${cue.tone}`}>{cue.text}</span> : null;

/** Sessions as rows, in the same columns wherever they are shown, so the eye can run down a page of them. */
export const SessionTable = ({ sessions, now, classes, marks, showHead }: { sessions: readonly TimetableSession[]; now: Date; classes: Readonly<Record<number, ClassRecord>>; marks: Readonly<Record<number, StudentAttendance[]>>; showHead: boolean }) => (
  <div className="roll">
    <table className="roll-table timetable-table">
      <colgroup><col className="timetable-time" /><col className="timetable-class" /><col className="timetable-places" /><col className="timetable-where" /><col className="timetable-tutors" /></colgroup>
      <thead className={showHead ? undefined : 'visually-hidden'}><tr><th scope="col">Time</th><th scope="col">Class</th><th scope="col">Enrolled</th><th scope="col">Where</th><th scope="col">Tutors</th></tr></thead>
      <tbody>
        {sessions.map(session => {
          const record = session.classId === null ? undefined : classes[session.classId];
          const places = record ? classPlaces(record) : undefined;
          const roll = rollState(session, session.classId === null ? undefined : marks[session.classId], now);
          const cue = nowCue(session, now);
          return (
            <tr key={session.id}>
              <td><span className="timetable-clock">{timeRange(session)}</span>{cue && <span className="detail"><CueMark cue={cue} /></span>}</td>
              <td className="link"><RecordLink entity="CourseClass" id={session.classId}>{session.name ?? 'Class'}</RecordLink> <span className="quiet">{session.code}</span>{roll && <span className="detail"><CueMark cue={roll} /> <Link className="roll-link" to={`/roll/${session.classId}/${session.id}`}>{roll.tone === 'success' ? 'Open the roll' : 'Mark the roll'}</Link></span>}</td>
              <td>{places && <><span className="fill-cell"><FillStrip enrolled={places.enrolled} maximum={places.maximum} minimum={places.minimum} cancelled={record?.isCancelled} /><span className="fill-figure">{places.enrolled}{places.maximum === null ? '' : ` of ${places.maximum}`}</span></span>{places.note && <span className="detail"><span className={`mark mark-${places.note.tone}`}>{places.note.text}</span></span>}</>}</td>
              <td>{whereHeld(session) || <span className="mark mark-attention">No room set</span>}</td>
              <td>{session.tutors?.join(', ') || <span className="mark mark-attention">No tutor set</span>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);
