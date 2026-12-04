import { getClass, getClassCosts, getClassSessions, getClassTutors, type ClassCost, type ClassRecord, type ClassSession, type ClassTutor } from '../api/classes';
import { formatMoney, whenParts } from '../lists/rules';
import { classCode, classPlaces, classStanding, inOrder, nextSession, sessionHours } from './classRules';
import { Fact, PartNote, RecordFrame, RecordLink, RelatedList, Section, Standing, usePart, When } from './kit';

const ClassBody = ({ value, id }: { value: ClassRecord; id: string }) => {
  // Asked for only once the class is known to exist: asked about a class that does not, the budget service
  // fails with a server error instead of saying so (release 124.2.2).
  const sessions = usePart<ClassSession[]>(signal => getClassSessions(id, signal), id);
  const tutors = usePart<ClassTutor[]>(signal => getClassTutors(id, signal), id);
  const costs = usePart<ClassCost[]>(signal => getClassCosts(id, signal), id);
  const places = classPlaces(value);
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

      <RelatedList title="Enrolments" entity="Enrolment" search={`courseClass.id == ${value.id}`} empty="Nobody has enrolled in this class yet." linkAttribute="student.contact.fullName" recordKey={id} />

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
  );
};

export const ClassRecordPage = () => (
  <RecordFrame<ClassRecord> noun="class" load={getClass} title={record => record.courseName}>
    {(value, id) => <ClassBody value={value} id={id} />}
  </RecordFrame>
);
