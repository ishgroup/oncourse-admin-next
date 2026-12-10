import { Notes } from './Notes';
import { Link } from 'react-router-dom';
import { getClass, getClassAssessments, getClassAttendance, getClassCosts, getClassSessions, getClassTrainingPlan, getClassTutors, type ClassAssessment, type ClassCost, type ClassRecord, type ClassSession, type ClassTutor, type StudentAttendance, type TrainingPlanLine } from '../api/classes';
import { formatMoney, whenParts } from '../lists/rules';
import { FillStrip } from './FillStrip';
import { assessmentProgress, attendanceRows, attendanceTotals, classCode, classPlaces, classStanding, inOrder, nextSession, sessionHours } from './classRules';
import { Day, Fact, PartNote, RecordFrame, RecordLink, RelatedList, Section, Standing, usePart, When } from './kit';

import { EditFields } from '../save/EditFields';
import { saveWhole, wholePath, type Whole } from '../save/save';
import { useMayChange } from '../save/useMayChange';
import { CLASS_FIELDS } from './classEdit';
import { TagsEdit } from './TagsEdit';

const ClassBody = ({ value, id, replace }: { value: ClassRecord; id: string; replace: (next: ClassRecord) => void }) => {
  const path = wholePath('courseClass', value.id);
  const may = useMayChange(path);
  // Asked for only once the class is known to exist: asked about a class that does not, the budget service
  // fails with a server error instead of saying so (release 124.2.2).
  const sessions = usePart<ClassSession[]>(signal => getClassSessions(id, signal), id);
  const tutors = usePart<ClassTutor[]>(signal => getClassTutors(id, signal), id);
  const costs = usePart<ClassCost[]>(signal => getClassCosts(id, signal), id);
  const attendance = usePart<StudentAttendance[]>(signal => getClassAttendance(id, signal), id);
  const assessments = usePart<ClassAssessment[]>(signal => getClassAssessments(id, signal), id);
  const plan = usePart<TrainingPlanLine[]>(signal => getClassTrainingPlan(id, signal), id);
  const places = classPlaces(value);
  const rolls = attendance.status === 'ready' && sessions.status === 'ready' ? attendanceRows(attendance.value, sessions.value) : [];
  const rollTotals = attendance.status === 'ready' && sessions.status === 'ready' ? attendanceTotals(rolls, sessions.value) : undefined;
  const ordered = sessions.status === 'ready' ? inOrder(sessions.value) : [];
  const next = nextSession(ordered);
  return (
    <>
      <div className="record-head">
        <p className="record-code">{classCode(value)}</p>
        <p className="muted">A class of <RecordLink entity="Course" id={value.courseId}>{value.courseName}</RecordLink></p>
        <Standing items={classStanding(value)} />
      </div>

      <div className="record-grid">
        <EditFields title="Places" what="the class settings" role="changing classes" record={value as unknown as Whole} fields={CLASS_FIELDS} may={may && !value.isCancelled}
          save={(shown, changes) => saveWhole(path, shown, changes)} onSaved={now => replace(now as unknown as ClassRecord)}
          note={<p className="edit-hint">"Shown on the website" and "Open for enrolment" take effect on the college website. Dates, rooms, tutors and fees are not changed here.</p>}>
          <p className="places-figure">
            <strong>{places.enrolled}</strong> enrolled{places.maximum !== null && <> of {places.maximum}</>}
          </p>
          <FillStrip enrolled={places.enrolled} maximum={places.maximum} minimum={places.minimum} cancelled={value.isCancelled} size="large" />
          {places.note && <p className={`mark mark-${places.note.tone}`}>{places.note.text}</p>}
          {!value.isCancelled && <p><Link to={`/quote?class=${value.id}`}>Price an enrolment in this class</Link></p>}
          <dl className="facts">
            <Fact label="Places left">{places.left ?? ''}</Fact>
            <Fact label="Minimum to run">{places.minimum ?? ''}</Fact>
            <Fact label="Cancelled enrolments">{value.canceledEnrolmentsCount}</Fact>
            <Fact label="Failed enrolments">{value.failedEnrolmentsCount}</Fact>
            <Fact label="Shown on the website">{value.isShownOnWeb ? 'Yes' : 'No'}</Fact>
            <Fact label="Open for enrolment">{value.isActive ? 'Yes' : 'No'}</Fact>
          </dl>
        </EditFields>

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
      <TagsEdit entity="CourseClass" service="courseClass" record={value as unknown as Whole & { id: number }} role="changing classes" locked={value.isCancelled} onSaved={now => replace(now as unknown as ClassRecord)} />

      <RelatedList title="Enrolments" entity="Enrolment" search={`courseClass.id == ${value.id}`} empty="Nobody has enrolled in this class yet." linkAttribute="student.contact.fullName" recordKey={id} known={[classCode(value), value.courseName]} />

      <Section title="Sessions" count={sessions.status === 'ready' ? sessions.value.length : undefined}>
        <PartNote part={sessions} empty="No sessions have been timetabled." />
        {ordered.length > 0 && (
          <div className="roll">
            <table className="roll-table">
              <thead><tr><th scope="col">Day</th><th scope="col">Time</th><th scope="col" className="figure">Hours</th><th scope="col">Room</th><th scope="col">Tutors</th><th scope="col">Roll</th></tr></thead>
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
                      <td className="short"><Link to={`/roll/${id}/${session.id}`}>Roll<span className="visually-hidden"> for {start?.day}</span></Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="Attendance">
        {(attendance.status !== 'ready' || sessions.status !== 'ready')
          ? <PartNote part={attendance.status === 'failed' || sessions.status === 'failed' ? { status: 'failed' } : { status: 'loading' }} empty="" />
          : rolls.length === 0 || !rollTotals
            ? <p className="muted">{rollTotals && rollTotals.sessionsHeld === 0 ? 'No sessions have been held yet.' : 'No attendance has been recorded.'}</p>
            : (
              <>
                <p>
                  <strong>{rollTotals.rate === null ? 'No rolls marked yet' : `${rollTotals.rate}% attendance`}</strong>
                  <span className="muted"> across {rollTotals.sessionsHeld} {rollTotals.sessionsHeld === 1 ? 'session' : 'sessions'} held</span>
                </p>
                {rollTotals.unmarked > 0 && <p className="mark mark-warn">{rollTotals.unmarked} {rollTotals.unmarked === 1 ? 'mark' : 'marks'} still to enter for sessions already held</p>}
                <div className="roll">
                  <table className="roll-table">
                    <thead><tr><th scope="col">Student</th><th scope="col" className="figure">Attended</th><th scope="col" className="figure">Part</th><th scope="col" className="figure">Absent, with reason</th><th scope="col" className="figure">Absent, no reason</th><th scope="col" className="figure">Not marked</th><th scope="col" className="figure">Rate</th></tr></thead>
                    <tbody>
                      {rolls.map(row => (
                        <tr key={row.contactId}>
                          <td className="link"><RecordLink entity="Contact" id={row.contactId}>{row.name}</RecordLink></td>
                          {[row.attended, row.partial, row.absentWithReason, row.absentWithoutReason, row.unmarked].map((count, index) => (
                            <td key={index} className={count === 0 ? 'figure quiet' : 'figure'}>{count}</td>
                          ))}
                          <td className={row.rate === null ? 'figure quiet' : 'figure'}>{row.rate === null ? 'Not marked' : `${row.rate}%`}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
      </Section>

      <div className="record-grid">
        <Section title="Assessments" count={assessments.status === 'ready' ? assessments.value.length : undefined}>
          <PartNote part={assessments} empty="No assessment tasks are attached to this class." />
          {assessments.status === 'ready' && assessments.value.length > 0 && (
            <ul className="plain-list">
              {assessments.value.map(assessment => {
                const progress = assessmentProgress(assessment);
                return (
                  <li key={assessment.id}>
                    <span>
                      <strong>{assessment.assessmentName || assessment.assessmentCode}</strong>
                      <span className="muted">{assessment.dueDate ? <>, due <Day value={assessment.dueDate} /></> : ', no due date'}</span>
                      {progress.toMark > 0 && <span className="mark mark-warn">{progress.toMark} to mark</span>}
                    </span>
                    <span className="figure">{progress.marked} marked of {progress.submitted} submitted</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title="Training plan" count={plan.status === 'ready' ? plan.value.length : undefined}>
          <PartNote part={plan} empty="This class has no units of competency." />
          {plan.status === 'ready' && plan.value.length > 0 && (
            <ul className="plain-list">
              {plan.value.map(line => (
                <li key={line.moduleId}>
                  <span><strong>{line.moduleName}</strong> <span className="muted">{line.moduleTitle}</span></span>
                  <span className="figure">{line.sessionIds.length} {line.sessionIds.length === 1 ? 'session' : 'sessions'}, {line.assessmentIds.length} {line.assessmentIds.length === 1 ? 'assessment' : 'assessments'}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="record-grid">
        <Section title="Tutors" count={tutors.status === 'ready' ? tutors.value.length : undefined}>
          <PartNote part={tutors} empty="No tutor has been assigned." />
          {tutors.status === 'ready' && tutors.value.length > 0 && (
            <ul className="plain-list">
              {tutors.value.map(tutor => (
                <li key={tutor.id}>
                  <strong>{tutor.tutorName}</strong>{tutor.roleName && <span className="muted">, {tutor.roleName}</span>}
                  {!tutor.confirmedOn && <span className="mark mark-warn">Not confirmed</span>}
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
      <Notes entity="CourseClass" id={value.id} />
    </>
  );
};

export const ClassRecordPage = () => (
  <RecordFrame<ClassRecord> noun="class" load={getClass} title={record => record.courseName}>
    {(value, id, replace) => <ClassBody value={value} id={id} replace={replace} />}
  </RecordFrame>
);
