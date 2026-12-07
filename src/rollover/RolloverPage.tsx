import { useEffect, useId, useState, type FormEvent } from 'react';
import { checkAccess } from '../api/access';
import { API_ROOT } from '../api/http';
import { RecordLink } from '../records/kit';
import { areaByKey } from '../registry';
import { Band } from '../shell/Band';
import { findSource, MOST, plan, type Planned } from './api';
import { dateOnly, firstToStart, moved, shiftToWeek, type Finding, type SourceClass } from './rules';
import { FillStrip } from '../records/FillStrip';

const day = new Intl.DateTimeFormat('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const short = new Intl.DateTimeFormat('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
const KIND: Readonly<Record<Finding['kind'], string>> = { holiday: 'College closed', room: 'Room in use', tutor: 'Tutor busy' };

type Found = { at: 'idle' } | { at: 'finding' } | { at: 'failed' } | { at: 'found'; classes: SourceClass[]; more: boolean };
type Preview = { at: 'idle' } | { at: 'building' } | { at: 'failed' } | { at: 'built'; planned: Planned[]; holidaysRead: boolean; timetableRead: boolean; days: number };

/**
 * Recasting last period's classes into the next one. This page does the reading half: choose what ran, say
 * when the new period starts, and see where every session would land and what would need fixing. It creates
 * nothing. Creating the classes is a separate step that is not built yet.
 */
export const RolloverPage = () => {
  const area = areaByKey('programs');
  const ids = useId();
  const [allowed, setAllowed] = useState<boolean | undefined>(undefined);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [typed, setTyped] = useState('');
  const [found, setFound] = useState<Found>({ at: 'idle' });
  const [chosen, setChosen] = useState<ReadonlySet<number>>(new Set());
  const [newFirst, setNewFirst] = useState('');
  const [preview, setPreview] = useState<Preview>({ at: 'idle' });
  const [onlyFix, setOnlyFix] = useState(false);
  const [problem, setProblem] = useState('');

  // The screen is for the people who plan a year: those whose role may duplicate classes.
  useEffect(() => {
    const controller = new AbortController();
    checkAccess(`${API_ROOT}/list/entity/courseClass/duplicate`, 'POST', controller.signal).then(setAllowed, () => { if (!controller.signal.aborted) setAllowed(true); });
    return () => controller.abort();
  }, []);

  if (!area) return null;
  const band = <Band area={area} title="Roll classes into a new period" />;
  if (allowed === undefined) return <>{band}<div className="page"><p className="muted" role="status">Checking your role.</p></div></>;
  if (!allowed) return <>{band}<div className="page"><p className="banner" role="alert">Your role does not include duplicating classes, which this screen is for. Ask whoever manages onCourse at your college.</p></div></>;

  const classes = found.at === 'found' ? found.classes : [];
  const picked = classes.filter(item => chosen.has(item.id));
  // Everything moves by the same whole number of weeks: the gap that puts the first chosen class into the chosen week.
  const leader = firstToStart(picked);
  const leaderStart = leader?.starts ? new Date(leader.starts) : undefined;
  const days = leaderStart && newFirst ? shiftToWeek(leaderStart, dateOnly(newFirst)) : undefined;
  const stale = () => setPreview({ at: 'idle' });

  const find = (event: FormEvent) => {
    event.preventDefault();
    if (!from || !to || dateOnly(to) < dateOnly(from)) { setProblem('Enter the first and last day of the period the classes ran in.'); return; }
    setProblem('');
    setFound({ at: 'finding' });
    stale();
    findSource(from, to, typed).then(
      answer => { setFound({ at: 'found', ...answer }); setChosen(new Set(answer.classes.filter(item => !item.cancelled).map(item => item.id))); },
      () => setFound({ at: 'failed' })
    );
  };
  const toggle = (id: number) => { setChosen(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; }); stale(); };

  const build = () => {
    if (days === undefined || picked.length === 0) return;
    setPreview({ at: 'building' });
    plan(picked, days).then(answer => setPreview({ at: 'built', ...answer, days }), () => setPreview({ at: 'failed' }));
  };

  const built = preview.at === 'built' ? preview : undefined;
  const toFix = built ? built.planned.filter(item => item.findings.length > 0 || item.unread) : [];
  const shown = built ? (onlyFix ? toFix : built.planned) : [];
  const count = (kind: Finding['kind']) => built ? built.planned.reduce((sum, item) => sum + item.findings.filter(finding => finding.kind === kind).length, 0) : 0;

  return (
    <>
      {band}
      <div className="page page-wide rollover">
        <p className="lede">Take the classes that ran in one period and see them recast into the next: same weekday, same place in the term. <strong>This is a preview. Nothing is created.</strong></p>

        <section className="card desk-step" aria-labelledby={`${ids}-one`}>
          <h2 id={`${ids}-one`}><span className="desk-number">1</span> Which classes ran</h2>
          <form className="rollover-form" onSubmit={find} noValidate>
            <div className="user-field"><label htmlFor={`${ids}-from`}>First day of that period</label><input id={`${ids}-from`} type="date" value={from} onChange={event => { setFrom(event.target.value); stale(); }} /></div>
            <div className="user-field"><label htmlFor={`${ids}-to`}>Last day classes started</label><input id={`${ids}-to`} type="date" value={to} onChange={event => setTo(event.target.value)} /></div>
            <div className="user-field"><label htmlFor={`${ids}-typed`}>Only courses matching <span className="muted">(optional)</span></label><input id={`${ids}-typed`} type="text" value={typed} onChange={event => setTyped(event.target.value)} placeholder="Course name or code" /></div>
            <button type="submit" className="button" disabled={found.at === 'finding'}>{found.at === 'finding' ? 'Finding' : 'Find classes'}</button>
          </form>
          {problem && <p className="user-problem" role="alert">{problem}</p>}
          {found.at === 'failed' && <p className="banner" role="alert">The classes could not be read. Try again.</p>}
          {found.at === 'found' && classes.length === 0 && <p className="muted">No classes started in that period.</p>}
          {found.at === 'found' && classes.length > 0 && (
            <>
              <p className="rollover-count"><strong>{picked.length}</strong> of {classes.length} chosen. Cancelled classes start unticked.{found.more && ` Only the first ${MOST} are shown; narrow the period or the courses to see the rest.`}</p>
              <p className="form-actions">
                <button type="button" className="button button-quiet" onClick={() => { setChosen(new Set(classes.map(item => item.id))); stale(); }}>Choose all</button>
                <button type="button" className="button button-quiet" onClick={() => { setChosen(new Set()); stale(); }}>Choose none</button>
              </p>
              <div className="roll">
                <table className="roll-table rollover-table">
                  <thead><tr><th scope="col">Roll over</th><th scope="col">Class</th><th scope="col">Started</th><th scope="col" className="figure">Enrolled</th><th scope="col">How it went</th></tr></thead>
                  <tbody>
                    {classes.map(item => (
                      <tr key={item.id}>
                        <td><input type="checkbox" aria-label={`Roll over ${item.name} ${item.code}`} checked={chosen.has(item.id)} onChange={() => toggle(item.id)} /></td>
                        <td className="link"><RecordLink entity="CourseClass" id={item.id}>{item.name}</RecordLink> <span className="quiet">{item.code}</span></td>
                        <td className="short">{item.starts ? day.format(new Date(item.starts)) : 'No date'}</td>
                        <td className="figure"><span className="fill-cell fill-cell-end">{item.enrolled !== null && <FillStrip enrolled={item.enrolled} maximum={item.maximum} minimum={null} cancelled={item.cancelled} />}<span className="fill-figure">{item.enrolled ?? '–'}{item.maximum !== null && ` of ${item.maximum}`}</span></span></td>
                        <td>{item.cancelled ? <span className="mark mark-attention">Cancelled</span> : item.enrolled === 0 ? <span className="mark">Nobody enrolled</span> : item.maximum !== null && item.enrolled !== null && item.enrolled >= item.maximum ? <span className="mark mark-success">Full</span> : 'Ran'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <section className="card desk-step" aria-labelledby={`${ids}-two`}>
          <h2 id={`${ids}-two`}><span className="desk-number">2</span> When the group starts</h2>
          <div className="rollover-form">
            <div className="user-field">
              <label htmlFor={`${ids}-new`}>Week the first class starts</label>
              <input id={`${ids}-new`} type="date" value={newFirst} aria-describedby={`${ids}-new-hint`} onChange={event => { setNewFirst(event.target.value); stale(); }} />
              <p className="muted" id={`${ids}-new-hint`}>Any day in that week. The other classes keep their weekdays and their spacing from it.</p>
            </div>
          </div>
          {!leader && <p className="muted">Choose the classes to roll over in step 1 first.</p>}
          {leader && leaderStart && days === undefined && <p className="muted">The first of the chosen classes is {leader.name} {leader.code}, which started on {day.format(leaderStart)}. Choose the week it should start in.</p>}
          {leader && leaderStart && days !== undefined && (
            days === 0 ? <p className="user-problem">That is the week {leader.name} {leader.code} already started in, so nothing would move.</p>
              : <p>{leader.name} {leader.code}, the first of the chosen classes, would start on <strong>{day.format(moved(leaderStart, days))}</strong> (it started on {short.format(leaderStart)}). Every chosen class moves the same <strong>{Math.abs(days) / 7} weeks {days > 0 ? 'later' : 'earlier'}</strong> and keeps its weekday.</p>
          )}
        </section>

        <section className="card desk-step" aria-labelledby={`${ids}-three`}>
          <h2 id={`${ids}-three`}><span className="desk-number">3</span> Where everything would land</h2>
          <p className="form-actions"><button type="button" className="button" disabled={preview.at === 'building' || picked.length === 0 || !days} onClick={build}>{preview.at === 'building' ? 'Building the preview' : `Preview ${picked.length} ${picked.length === 1 ? 'class' : 'classes'}`}</button></p>
          {preview.at === 'building' && <p className="muted" role="status">Reading each class's sessions, the holidays and the timetable at the new dates.</p>}
          {preview.at === 'failed' && <p className="banner" role="alert">The preview could not be built. Nothing was changed. Try again.</p>}
          {built && (
            <>
              <p className="rollover-summary" role="status">
                <strong>{built.planned.length}</strong> {built.planned.length === 1 ? 'class' : 'classes'}, <strong>{built.planned.reduce((sum, item) => sum + item.sessions, 0)}</strong> sessions.{' '}
                {toFix.length === 0 ? 'Nothing would need fixing.' : <><strong>{toFix.length}</strong> {toFix.length === 1 ? 'class needs' : 'classes need'} a look: {count('holiday')} sessions while the college is closed, {count('room')} room clashes, {count('tutor')} tutor clashes.</>}
              </p>
              {!built.holidaysRead && <p className="banner">The holidays could not be read, so sessions on a holiday are not flagged.</p>}
              {!built.timetableRead && <p className="banner">The timetable at the new dates could not be read, so clashes are checked only between the classes in this run.</p>}
              {toFix.length > 0 && <label className="sign-in-check"><input type="checkbox" checked={onlyFix} onChange={event => setOnlyFix(event.target.checked)} /> Show only classes that need a look</label>}
              <div className="roll">
                <table className="roll-table rollover-table">
                  <thead><tr><th scope="col">Class</th><th scope="col">New first session</th><th scope="col" className="figure">Sessions</th><th scope="col">What would need fixing</th></tr></thead>
                  <tbody>
                    {shown.map(item => (
                      <tr key={item.source.id}>
                        <td className="link"><RecordLink entity="CourseClass" id={item.source.id}>{item.source.name}</RecordLink> <span className="quiet">{item.source.code}</span></td>
                        <td className="short">{item.firstNew ? day.format(item.firstNew) : 'No sessions'}</td>
                        <td className="figure">{item.sessions}</td>
                        <td>
                          {item.unread && <span className="mark mark-attention">Sessions could not be read</span>}
                          {!item.unread && item.findings.length === 0 && <span className="quiet">Nothing</span>}
                          {item.findings.length > 0 && (
                            <ul className="rollover-findings">
                              {item.findings.slice(0, 6).map((finding, index) => <li key={index}><span className="mark mark-attention">{KIND[finding.kind]}</span> {short.format(finding.when)}: {finding.what}</li>)}
                              {item.findings.length > 6 && <li className="muted">and {item.findings.length - 6} more</li>}
                            </ul>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="note">Nothing has been created. Creating these classes from this preview is the next step and is not built yet. Until then, the existing Duplicate function in the class list does the copy with a shift of {Math.abs(built.days)} days.</p>
            </>
          )}
        </section>
      </div>
    </>
  );
};
