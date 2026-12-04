import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { getClass, getClassCosts, getClassSessions, getClassTutors, type ClassCost, type ClassRecord, type ClassSession, type ClassTutor } from '../api/classes';
import { ApiError } from '../api/http';
import { getList, type ListResponse } from '../api/list';
import { listByKey, recordAddress } from '../lists/definitions';
import { RollTable } from '../lists/RollTable';
import { formatMoney, whenParts } from '../lists/rules';
import { areaByKey, FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { Band } from '../shell/Band';
import { classCode, classPlaces, classStanding, inOrder, nextSession, sessionHours } from './classRules';

/** A part of the record that loads on its own, so one slow or refused part never hides the rest. */
type Part<T> = { status: 'loading' } | { status: 'ready'; value: T } | { status: 'failed' };

const usePart = <T,>(load: (signal: AbortSignal) => Promise<T>, key: string | undefined): Part<T> => {
  const [part, setPart] = useState<Part<T>>({ status: 'loading' });
  useEffect(() => {
    setPart({ status: 'loading' });
    if (key === undefined) return;
    const controller = new AbortController();
    load(controller.signal)
      .then(value => setPart({ status: 'ready', value }))
      .catch(() => { if (!controller.signal.aborted) setPart({ status: 'failed' }); });
    return () => controller.abort();
    // The loader is rebuilt on every render; the key says which record the parts belong to, once it is known to exist.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return part;
};

const Section = ({ title, count, children }: { title: string; count?: number; children: ReactNode }) => (
  <section className="card record-section" aria-label={title}>
    <h2>{title}{count !== undefined && <span className="count"> {count}</span>}</h2>
    {children}
  </section>
);

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  // Zero is an answer; only a missing value is "not set".
  <div className="fact"><dt>{label}</dt><dd>{children === 0 ? '0' : children || <span className="quiet">Not set</span>}</dd></div>
);

const When = ({ value }: { value: string | null }) => {
  const parts = whenParts(value);
  return parts ? <>{parts.day}, {parts.time}</> : null;
};

const PartNote = ({ part, empty }: { part: Part<unknown[]>; empty: string }) => {
  if (part.status === 'loading') return <p className="muted">Loading…</p>;
  if (part.status === 'failed') return <p className="muted">This part could not be loaded. The rest of the record is unaffected.</p>;
  return part.value.length === 0 ? <p className="muted">{empty}</p> : null;
};

export const ClassRecordPage = () => {
  const { listKey = '', id = '' } = useParams();
  const list = listByKey(listKey);
  const { canOpen } = useSession();
  const [record, setRecord] = useState<{ status: 'loading' } | { status: 'ready'; value: ClassRecord } | { status: 'error'; message: string }>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!/^\d+$/.test(id)) return;
    const controller = new AbortController();
    setRecord({ status: 'loading' });
    getClass(id, controller.signal)
      .then(value => setRecord({ status: 'ready', value }))
      .catch(error => {
        if (controller.signal.aborted) return;
        const failure = error instanceof ApiError ? error.failure : undefined;
        setRecord({ status: 'error', message: failure === 'forbidden' ? 'Your role does not allow this class.' : failure === 'rejected' ? 'There is no class with this number.' : 'The class could not be loaded.' });
      });
    return () => controller.abort();
  }, [id, attempt]);

  // The parts are asked for only once the class is known to exist: asked about a class that does not, the
  // budget service fails with a server error instead of saying so (release 124.2.2).
  const found = record.status === 'ready' ? id : undefined;
  const sessions = usePart<ClassSession[]>(signal => getClassSessions(id, signal), found);
  const tutors = usePart<ClassTutor[]>(signal => getClassTutors(id, signal), found);
  const costs = usePart<ClassCost[]>(signal => getClassCosts(id, signal), found);
  // The class's enrolments come from the enrolment list, so they show the columns this person already chose.
  const enrolments = usePart<ListResponse>(signal => getList({ entity: 'Enrolment', search: `courseClass.id == ${Number(id)}`, pageSize: 50, offset: 0 }, signal), found);

  const entry = FUNCTIONS.find(candidate => candidate.key === listKey);
  if (!list || list.entity !== 'CourseClass' || !/^\d+$/.test(id)) return <Navigate to="/areas" replace />;
  if (entry && !canOpen(entry)) return <Navigate to="/areas" replace />;
  const area = entry ? areaByKey(entry.area) : undefined;
  if (!area) return <Navigate to="/areas" replace />;

  const existing = `${list.legacyRecordPath}${id}`;
  const value = record.status === 'ready' ? record.value : undefined;
  const places = value ? classPlaces(value) : undefined;
  const ordered = sessions.status === 'ready' ? inOrder(sessions.value) : [];
  const next = nextSession(ordered);
  const enrolmentList = listByKey('enrolments');

  return (
    <>
      <Band
        area={area}
        title={value ? value.courseName : 'Class'}
        currentList={list.key}
        within={{ title: list.title, to: `/list/${list.key}` }}
        action={<a className="button button-quiet" href={existing}>Edit in existing onCourse</a>}
      />
      <div className="page page-wide record">
        {record.status === 'loading' && <p className="muted" role="status">Loading…</p>}
        {record.status === 'error' && (
          <div className="banner" role="alert">
            {record.message}{' '}
            <button type="button" className="link-button" onClick={() => setAttempt(count => count + 1)}>Try again</button>
          </div>
        )}

        {value && places && (
          <>
            <div className="record-head">
              <p className="record-code">{classCode(value)}</p>
              <ul className="standing" aria-label="Status">
                {classStanding(value).map(item => <li key={item.label} className={`mark mark-${item.tone}`}>{item.label}</li>)}
              </ul>
            </div>

            <div className="record-grid">
              <Section title="Places">
                <p className="places-figure">
                  <strong>{places.enrolled}</strong> enrolled{places.maximum !== null && <> of {places.maximum}</>}
                </p>
                {places.maximum !== null && (
                  <div className="meter" role="img" aria-label={`${places.percent}% of places filled`}><span style={{ width: `${places.percent}%` }} /></div>
                )}
                {places.note && <p className={`mark mark-${places.note.tone}`}>{places.note.text}</p>}
                <dl className="facts">
                  <Fact label="Places left">{places.left ?? ''}</Fact>
                  <Fact label="Minimum to run">{places.minimum ?? ''}</Fact>
                  <Fact label="Cancelled enrolments">{value.canceledEnrolmentsCount}</Fact>
                  <Fact label="Failed enrolments">{value.failedEnrolmentsCount}</Fact>
                </dl>
              </Section>

              <Section title="When">
                <dl className="facts">
                  <Fact label="Starts"><When value={value.startDateTime} /></Fact>
                  <Fact label="Ends"><When value={value.endDateTime} /></Fact>
                  <Fact label="Next session">{next ? <When value={next.start} /> : ''}</Fact>
                  <Fact label="Sessions">{sessions.status === 'ready' ? sessions.value.length : ''}</Fact>
                  <Fact label="Type">{value.type}</Fact>
                  <Fact label="Delivery">{value.deliveryMode}</Fact>
                </dl>
              </Section>

              <Section title="Fee">
                <dl className="facts">
                  <Fact label="Fee, before GST">{formatMoney(value.feeExcludeGST)}</Fact>
                  <Fact label="Deposit">{formatMoney(value.deposit)}</Fact>
                  <Fact label="Funding">{value.fundingSource}</Fact>
                  <Fact label="Census date">{whenParts(value.censusDate)?.day}</Fact>
                </dl>
              </Section>
            </div>

            <Section title="Enrolments" count={enrolments.status === 'ready' ? enrolments.value.filteredCount : undefined}>
              {enrolments.status === 'ready' && enrolments.value.rows.length > 0 && enrolmentList
                ? <RollTable columns={enrolments.value.columns} rows={enrolments.value.rows} recordHref={row => recordAddress(enrolmentList, row)} linkAttribute="student.contact.fullName" />
                : <PartNote part={enrolments.status === 'ready' ? { status: 'ready', value: enrolments.value.rows } : enrolments} empty="Nobody has enrolled in this class yet." />}
              {enrolments.status === 'ready' && enrolments.value.filteredCount > enrolments.value.rows.length && (
                <p className="muted">Showing the first {enrolments.value.rows.length}. The existing class screen lists them all.</p>
              )}
            </Section>

            <Section title="Sessions" count={sessions.status === 'ready' ? sessions.value.length : undefined}>
              <PartNote part={sessions} empty="No sessions have been timetabled." />
              {ordered.length > 0 && (
                <div className="roll">
                  <table className="roll-table">
                    <thead><tr><th scope="col">Day</th><th scope="col">Time</th><th scope="col" className="figure">Hours</th><th scope="col">Room</th><th scope="col">Tutors</th></tr></thead>
                    <tbody>
                      {ordered.map(session => {
                        const start = whenParts(session.start);
                        const end = whenParts(session.end);
                        const where = [session.room, session.site].filter(Boolean).join(', ');
                        return (
                          <tr key={session.id}>
                            <td className="short">{start?.day}</td>
                            <td className="short">{start?.time} to {end?.time}</td>
                            <td className="figure">{sessionHours(session)}</td>
                            <td className={where ? undefined : 'quiet'}>{where || 'Not set'}</td>
                            <td className={session.tutors.length ? undefined : 'quiet'}>{session.tutors.join(', ') || 'Not set'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Section>

            <div className="record-grid">
              <Section title="Tutors" count={tutors.status === 'ready' ? tutors.value.length : undefined}>
                <PartNote part={tutors} empty="No tutor has been assigned." />
                {tutors.status === 'ready' && tutors.value.length > 0 && (
                  <ul className="plain-list">
                    {tutors.value.map(tutor => (
                      <li key={tutor.id}>
                        <strong>{tutor.tutorName}</strong>{tutor.roleName && <span className="muted">, {tutor.roleName}</span>}
                        {!tutor.confirmedOn && <span className="mark mark-attention">Not confirmed</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              <Section title="Budget lines" count={costs.status === 'ready' ? costs.value.length : undefined}>
                <PartNote part={costs} empty="No budget lines." />
                {costs.status === 'ready' && costs.value.length > 0 && (
                  <ul className="plain-list">
                    {costs.value.map(cost => (
                      <li key={cost.id}>
                        <span><strong>{cost.description || cost.flowType}</strong><span className="muted">, {cost.flowType.toLowerCase()}, {cost.repetitionType.toLowerCase()}</span></span>
                        <span className="figure">{formatMoney(cost.perUnitAmountExTax)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              {value.allOutcomesCount > 0 && (
                <Section title="Outcomes" count={value.allOutcomesCount}>
                  <dl className="facts">
                    <Fact label="In progress">{value.inProgressOutcomesCount}</Fact>
                    <Fact label="Pass">{value.passOutcomesCount}</Fact>
                    <Fact label="Fail">{value.failedOutcomesCount}</Fact>
                    <Fact label="Withdrawn">{value.withdrawnOutcomesCount}</Fact>
                  </dl>
                </Section>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
};
