import { Link } from 'react-router-dom';
import type { ClassRecord, StudentAttendance } from '../api/classes';
import { classPlaces } from '../records/classRules';
import { RecordLink } from '../records/kit';
import { nowCue, rollState, timeRange, type TimetableSession } from './rules';
import { daySpan, hourMarks, nowAt, placed, roomLanes } from './timeline';

const clock = new Intl.DateTimeFormat('en-AU', { hour: 'numeric', minute: '2-digit' });
const LINE = 72;

/** What a block says about itself, for its colour: on now, a roll to mark, a roll marked, later, or done. */
const stateOf = (session: TimetableSession, now: Date, marks: readonly StudentAttendance[] | undefined) => {
  const roll = rollState(session, marks, now);
  const cue = nowCue(session, now);
  if (cue?.text === 'On now') return { state: 'now', roll };
  if (roll?.tone === 'attention') return { state: 'due', roll };
  if (roll?.tone === 'success') return { state: 'marked', roll };
  if (new Date(session.start) > now) return { state: 'later', roll };
  return { state: 'done', roll };
};

/**
 * One day's sessions as a timeline: a row for each room, each session placed by its times, and a line at
 * the present moment. Every block is the class's own link, with the roll beside it when the roll is due.
 * The same sessions are always available as a list.
 */
export const DayTimeline = ({ sessions, day, now, classes, marks }: { sessions: readonly TimetableSession[]; day: Date; now: Date; classes: Readonly<Record<number, ClassRecord>>; marks: Readonly<Record<number, StudentAttendance[]>> }) => {
  const span = daySpan(sessions, day);
  const lanes = roomLanes(sessions);
  const nowLeft = nowAt(now, span, day);
  return (
    <div className="timeline" role="group" aria-label="Sessions by room">
      <div className="timeline-scale" aria-hidden="true">
        <span />
        <div className="timeline-hours">
          {hourMarks(span).map(mark => <span key={mark.hour} style={{ left: `${mark.left}%` }}>{mark.label}</span>)}
          {nowLeft !== undefined && <span className={`timeline-now-label${nowLeft > 90 ? ' timeline-now-end' : nowLeft < 10 ? ' timeline-now-start' : ''}`} style={{ left: `${nowLeft}%` }}>Now {clock.format(now)}</span>}
        </div>
      </div>
      {lanes.map(lane => (
        <div className="timeline-lane" key={lane.key}>
          <div className="timeline-room">
            {lane.room ?? <span className="mark mark-attention">No room set</span>}
            {lane.site && <span className="quiet">{lane.site}</span>}
            {lane.clash && <span className="mark mark-attention">Sessions overlap</span>}
          </div>
          <div className="timeline-track" style={{ height: `${lane.lines.length * LINE}px` }}>
            {hourMarks(span).map(mark => <span key={mark.hour} className="timeline-tick" style={{ left: `${mark.left}%` }} aria-hidden="true" />)}
            {nowLeft !== undefined && <span className="timeline-now" style={{ left: `${nowLeft}%` }} aria-hidden="true" />}
            {lane.lines.map((line, row) => line.map(session => {
              const place = placed(session, span, day);
              const record = session.classId === null ? undefined : classes[session.classId];
              const places = record ? classPlaces(record) : undefined;
              const { state, roll } = stateOf(session, now, session.classId === null ? undefined : marks[session.classId]);
              const rollDue = roll && roll.tone === 'attention' && session.classId !== null;
              return (
                <div key={session.id} className="timeline-block" data-state={state} style={{ left: `${place.left}%`, width: `${place.width}%`, top: `${row * LINE + 4}px` }}>
                  <span className="timeline-title"><RecordLink entity="CourseClass" id={session.classId}>{session.name ?? 'Class'}</RecordLink> <span className="timeline-code">{session.code}</span></span>
                  <span className="timeline-meta">
                    {timeRange(session)}
                    {places && <> · {places.enrolled}{places.maximum === null ? '' : ` of ${places.maximum}`}</>}
                    {state === 'now' && ' · on now'}
                    {roll?.tone === 'success' && ' · roll marked'}
                  </span>
                  {rollDue && <Link className="timeline-roll" to={`/roll/${session.classId}/${session.id}`}>Mark the roll</Link>}
                </div>
              );
            }))}
          </div>
        </div>
      ))}
    </div>
  );
};
