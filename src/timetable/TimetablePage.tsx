import { ExternalLink } from 'lucide-react';
import { useMemo, type CSSProperties } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { classPlaces } from '../records/classRules';
import { FillStrip } from '../records/FillStrip';
import { RecordLink, usePart } from '../records/kit';
import { FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { useMedia } from '../shell/useMedia';
import { Badge, Button, Card, Chip, Chips, Panel, Section, SessionCard, System } from '../ui';
import { needsCover, nowCue, rollState, sessionDay, startTime, timeRange, week, weekColumns, whereHeld, type Cue, type TimetableSession } from './rules';
import { loadSessions, useSessionExtras } from './SessionTable';
import '../lists/system/list.css';
import './timetable.css';

const kindOf = (cue: Cue) => cue.tone === 'plain' ? 'off' as const : cue.tone;

/** Timetable in the design system's shape: a week in day columns, today marked, a session opening beside the week. */
export const TimetablePage = () => {
  const { canOpen } = useSession();
  const [params, setParams] = useSearchParams();
  const wide = useMedia('(min-width: 1100px)');
  const offset = Number(params.get('w')) || 0;
  const gapsOnly = params.get('c') === 'gaps';
  const openId = Number(params.get('open')) || undefined;
  const now = useMemo(() => new Date(), []);
  const range = useMemo(() => week(now, offset), [now, offset]);
  const part = usePart<TimetableSession[]>(signal => loadSessions(range.from, range.to, signal), `timetable:${offset}`);
  const shown = part.status === 'ready' ? part.value : undefined;
  const { classes, marks } = useSessionExtras(shown, now);
  const entry = FUNCTIONS.find(candidate => candidate.key === 'timetable');
  if (!entry || !canOpen(entry)) return <Navigate to="/areas" replace />;

  const go = (next: { w?: number; c?: boolean; open?: number | null }) => {
    const w = next.w ?? offset, c = next.c ?? gapsOnly, open = next.open === undefined ? openId : next.open;
    setParams(Object.fromEntries(Object.entries({ w: w ? String(w) : '', c: c ? 'gaps' : '', open: open ? String(open) : '' }).filter(([, value]) => value)));
  };
  const sessions = shown ?? [];
  const missing = sessions.filter(needsCover).length;
  const columns = weekColumns(range.from, gapsOnly ? sessions.filter(needsCover) : sessions, now);
  const opened = sessions.find(session => session.id === openId);
  const record = opened?.classId == null ? undefined : classes[opened.classId];
  const places = record ? classPlaces(record) : undefined;
  const roll = opened ? rollState(opened, opened.classId === null ? undefined : marks[opened.classId], now) : undefined;
  const cue = opened ? nowCue(opened, now) : undefined;

  return (
    <System className={opened && wide ? 'slist slist--open' : 'slist'}>
      <Card className="slist-card" label="Timetable">
        <div className="slist-head">
          <h1 className="slist-title">Timetable{part.status === 'ready' && <span className="slist-count">{sessions.length}</span>}</h1>
          <span className="slist-head-actions"><a className="oc-btn" href={entry.legacyPath}><ExternalLink className="oc-ic" aria-hidden="true" />Open in existing onCourse</a></span>
        </div>
        <div className="tt-nav">
          <h2 aria-live="polite">{range.label}</h2>
          <Button onClick={() => go({ w: offset - 1, open: null })}>Earlier</Button>
          <Button onClick={() => go({ w: 0, open: null })} disabled={offset === 0}>This week</Button>
          <Button onClick={() => go({ w: offset + 1, open: null })}>Later</Button>
        </div>
        <div className="slist-chips">
          <Chips label="Quick filters">
            <Chip on={!gapsOnly} onClick={() => go({ c: false, open: null })}>All</Chip>
            <Chip on={gapsOnly} onClick={() => go({ c: true, open: null })}>{`Needs a room or tutor${part.status === 'ready' ? ` (${missing})` : ''}`}</Chip>
          </Chips>
        </div>
        {part.status === 'loading' && <p className="slist-empty" role="status">Loading…</p>}
        {part.status === 'failed' && <p className="slist-empty" role="alert">The timetable could not be loaded. Your role may not include it, or onCourse could not be reached.</p>}
        {part.status === 'ready' && sessions.length === 0 && <p className="slist-empty">No sessions are timetabled this week.</p>}
        {part.status === 'ready' && sessions.length > 0 && (
          <div className="tt-week" style={{ '--tt-days': columns.length } as CSSProperties}>
            {columns.map(column => (
              <section key={column.key} className={column.today ? 'tt-day tt-day--today' : 'tt-day'} aria-label={column.heading}>
                <h3>{column.title}{column.today && ' · today'}</h3>
                {column.sessions.length === 0 && <p className="tt-day-empty">{gapsOnly ? 'Nothing missing' : 'Nothing on'}</p>}
                {column.sessions.map(session => (
                  <SessionCard key={session.id} time={startTime(session)} name={session.name ?? 'Class'} selected={opened?.id === session.id} gap={needsCover(session)}
                    place={[session.room ?? 'No room', session.tutors?.join(', ') || 'No tutor'].join(' · ')} onOpen={() => go({ open: session.id })} />
                ))}
              </section>
            ))}
          </div>
        )}
        {part.status === 'ready' && sessions.length > 0 && <p className="tt-note">Times are shown in your own time zone. A session with no room or tutor has an amber edge.</p>}
      </Card>
      {opened && (
        <div className="slist-panel">
          <Panel code={opened.code ?? undefined} title={opened.name ?? 'Class'} badges={(cue || roll) && <span className="slist-badges">{cue && <Badge kind={kindOf(cue)}>{cue.text}</Badge>}{roll && <Badge kind={kindOf(roll)}>{roll.text}</Badge>}</span>}>
            <Section title="Session">
              <dl className="slist-facts">
                <div><dt>When</dt><dd>{sessionDay(opened)}, {timeRange(opened)}</dd></div>
                <div><dt>Where</dt><dd>{whereHeld(opened) || <Badge kind="warn">No room set</Badge>}</dd></div>
                <div><dt>Tutors</dt><dd>{opened.tutors?.join(', ') || <Badge kind="bad">No tutor</Badge>}</dd></div>
                {places && <div><dt>Enrolled</dt><dd><FillStrip enrolled={places.enrolled} maximum={places.maximum} minimum={places.minimum} cancelled={record?.isCancelled} /> {places.enrolled}{places.maximum === null ? '' : ` of ${places.maximum}`}</dd></div>}
              </dl>
            </Section>
            <Section>
              <div className="slist-actions">
                {opened.classId !== null && <RecordLink entity="CourseClass" id={opened.classId}><span className="oc-btn oc-btn--primary">Open the class</span></RecordLink>}
                {roll && opened.classId !== null && <Link className="oc-btn" to={`/roll/${opened.classId}/${opened.id}`}>{roll.tone === 'ok' ? 'Open the roll' : 'Mark the roll'}</Link>}
                <Button onClick={() => go({ open: null })}>Close</Button>
              </div>
            </Section>
          </Panel>
        </div>
      )}
    </System>
  );
};
