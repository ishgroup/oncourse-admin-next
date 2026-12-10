import { useState } from 'react';
import { getContact, getCourse, getEnrolment, getInvoice, type ContactRecord, type CourseRecord, type EnrolmentRecord, type InvoiceRecord } from '../api/records';
import { formatMoney } from '../lists/rules';
import { ClassPeek } from './ClassPeek';
import { OutcomePeek } from './Peeks';
import { Day, Fact, RecordFrame, RecordLink, RelatedList, Section, Standing, When } from './kit';
import { addressLine, contactKinds, contactName, courseClassCounts, courseStanding, invoiceStanding, invoiceTitle, lineTotal, totalOwing } from './recordRules';

import { Notes } from './Notes';
import { AddToWaitingList } from './AddToWaitingList';
import { EditFields } from '../save/EditFields';
import { saveWhole, wholePath, type Whole } from '../save/save';
import { useMayChange } from '../save/useMayChange';
import { CONTACT_CHOICES, contactFields } from './contactEdit';
import { COURSE_FIELDS } from './courseEdit';
import { TagsEdit } from './TagsEdit';

const CourseBody = ({ value, id, replace }: { value: CourseRecord; id: string; replace: (next: CourseRecord) => void }) => {
  const counts = courseClassCounts(value);
  const [waitingRound, setWaitingRound] = useState(0);
  const path = wholePath('course', value.id);
  const may = useMayChange(path);
  return (
    <>
      <div className="record-head">
        <p className="record-code">{value.code}</p>
        <Standing items={courseStanding(value)} />
      </div>
      <div className="record-grid">
        <Section title="Classes">
          {counts.length === 0
            ? <p className="muted">This course has no classes yet.</p>
            : <dl className="facts">{counts.map(item => <Fact key={item.label} label={item.label}>{item.count}</Fact>)}</dl>}
        </Section>
        <EditFields title="Course details" what="the course details" role="changing courses" record={value as unknown as Whole} fields={COURSE_FIELDS} may={may}
          save={(shown, changes) => saveWhole(path, shown, changes)} onSaved={now => replace(now as unknown as CourseRecord)}
          note={<p className="edit-hint">Changing the status changes whether this course shows on the college website.</p>}>
          <dl className="facts">
            <Fact label="How people enrol">{value.enrolmentType}</Fact>
            <Fact label="Waiting lists">{value.allowWaitingLists ? 'Allowed' : 'Not allowed'}</Fact>
            <Fact label="On the waiting list">{value.studentWaitingListCount}</Fact>
          </dl>
        </EditFields>
        <Section title="Qualification">
          <dl className="facts">
            <Fact label="National code">{value.qualNationalCode}</Fact>
            <Fact label="Level">{value.qualLevel}</Fact>
            <Fact label="Title">{value.qualTitle}</Fact>
            <Fact label="Reportable hours">{value.reportableHours}</Fact>
          </dl>
        </Section>
      </div>
      <TagsEdit entity="Course" service="course" record={value as unknown as Whole & { id: number }} role="changing courses" onSaved={now => replace(now as unknown as CourseRecord)} />
      <RelatedList title="Classes of this course" entity="CourseClass" search={`course.id == ${value.id}`} empty="This course has no classes yet." recordKey={id} peek={id => <ClassPeek id={id} />} />
      {value.allowWaitingLists && <AddToWaitingList courseId={value.id} courseName={value.name} onAdded={() => setWaitingRound(round => round + 1)} />}
      <RelatedList title="On the waiting list" entity="WaitingList" search={`course.id == ${value.id}`} empty="Nobody is waiting for this course." recordKey={`${id}/waiting/${waitingRound}`} />
      {value.modules.length > 0 && (
        <Section title="Units of competency" count={value.modules.length}>
          <ul className="plain-list">
            {value.modules.map(module => <li key={module.id}><span><strong>{module.nationalCode}</strong> <span className="muted">{module.title}</span></span></li>)}
          </ul>
        </Section>
      )}
      <Notes entity="Course" id={value.id} />
    </>
  );
};

export const CourseRecordPage = () => (
  <RecordFrame<CourseRecord> noun="course" load={getCourse} title={record => record.name}>
    {(value, id, replace) => <CourseBody value={value} id={id} replace={replace} />}
  </RecordFrame>
);

const ContactBody = ({ value, id, replace }: { value: ContactRecord; id: string; replace: (next: ContactRecord) => void }) => {
  const owing = totalOwing(value.financialData);
  const address = addressLine(value);
  const path = wholePath('contact', value.id);
  const may = useMayChange(path);
  // The record is sent back whole, so what is held here is everything the server sent, not only what is shown.
  const whole = value as unknown as Whole;
  const save = (shown: Whole, changes: Whole) => saveWhole(path, shown, changes);
  const saved = (now: Whole) => replace(now as unknown as ContactRecord);
  return (
    <>
      <div className="record-head">
        {value.student?.studentNumber != null && <p className="record-code">Student {value.student.studentNumber}</p>}
        <Standing items={contactKinds(value)} />
      </div>
      <div className="record-grid">
        <EditFields title="Contact details" what="the contact details" role="changing contacts" record={whole} fields={contactFields(value.isCompany)} save={save} onSaved={saved} may={may}>
          <dl className="facts">
            <Fact label="Email">{value.email && <a href={`mailto:${value.email}`}>{value.email}</a>}</Fact>
            <Fact label="Mobile">{value.mobilePhone}</Fact>
            <Fact label="Home phone">{value.homePhone}</Fact>
            <Fact label="Work phone">{value.workPhone}</Fact>
            {!value.isCompany && <Fact label="Date of birth"><Day value={value.birthDate} /></Fact>}
          </dl>
          <dl className="facts facts-one"><Fact label="Address">{address}</Fact></dl>
        </EditFields>
        <EditFields title="May be contacted by" what="the contact choices" role="changing contacts" record={whole} fields={CONTACT_CHOICES} save={save} onSaved={saved} may={may}>
          <dl className="facts">
            <Fact label="Email">{value.allowEmail ? 'Yes' : 'No'}</Fact>
            <Fact label="SMS">{value.allowSms ? 'Yes' : 'No'}</Fact>
            <Fact label="Post">{value.allowPost ? 'Yes' : 'No'}</Fact>
          </dl>
        </EditFields>
        <Section title="Money">
          <p className="places-figure"><strong>{formatMoney(Math.abs(owing))}</strong> {owing > 0 ? 'owing' : owing < 0 ? 'in credit' : 'owing'}</p>
          {owing > 0 && <p className="mark mark-warn">Has an amount outstanding</p>}
        </Section>
      </div>
      {value.student && <RelatedList title="Enrolments" entity="Enrolment" search={`student.contact.id == ${value.id}`} empty="No enrolments." linkAttribute="courseClass.course.name" recordKey={id} known={[contactName(value)]} />}
      <RelatedList title="Invoices" entity="AbstractInvoice" search={`contact.id == ${value.id}`} empty="No invoices." linkAttribute="invoiceNumber" recordKey={id} known={[contactName(value)]} />
      <RelatedList title="Messages" entity="Message" search={`contact.id == ${value.id}`} empty="No messages have been sent to this person." linkAttribute="emailSubject" recordKey={id} known={[contactName(value)]} />
      <Notes entity="Contact" id={value.id} />
    </>
  );
};

export const ContactRecordPage = () => (
  <RecordFrame<ContactRecord> noun="contact" load={getContact} title={contactName}>
    {(value, id, replace) => <ContactBody value={value} id={id} replace={replace} />}
  </RecordFrame>
);

const EnrolmentBody = ({ value, id }: { value: EnrolmentRecord; id: string }) => (
  <>
    <div className="record-head">
      <Standing items={[{ label: value.displayStatus, tone: /active|success/i.test(value.displayStatus) ? 'ok' : /cancel|fail|refund/i.test(value.displayStatus) ? 'warn' : 'off' }]} />
    </div>
    <div className="record-grid">
      <Section title="Who and what">
        <dl className="facts facts-one">
          <Fact label="Student"><RecordLink entity="Contact" id={value.studentContactId}>{value.studentName}</RecordLink></Fact>
          <Fact label="Class"><RecordLink entity="CourseClass" id={value.courseClassId}>{value.courseClassName}</RecordLink></Fact>
        </dl>
      </Section>
      <Section title="How it was made">
        <dl className="facts">
          <Fact label="Enrolled"><When value={value.createdOn} /></Fact>
          <Fact label="Source">{value.source}</Fact>
          <Fact label="Confirmation">{value.confirmationStatus}</Fact>
          <Fact label="Attendance">{value.attendanceType}</Fact>
        </dl>
      </Section>
      <Section title="Funding">
        <dl className="facts">
          <Fact label="Funding source">{value.fundingSource}</Fact>
          <Fact label="Study reason">{value.studyReason}</Fact>
          <Fact label="Invoices">{value.invoicesCount}</Fact>
          <Fact label="Outcomes">{value.outcomesCount}</Fact>
        </dl>
      </Section>
    </div>
    <RelatedList title="Outcomes" entity="Outcome" search={`enrolment.id == ${value.id}`} empty="No outcomes recorded." recordKey={id} peek={outcomeId => <OutcomePeek id={outcomeId} />} />
    <Notes entity="Enrolment" id={value.id} />
  </>
);

export const EnrolmentRecordPage = () => (
  <RecordFrame<EnrolmentRecord> noun="enrolment" load={getEnrolment} title={record => record.studentName}>
    {(value, id) => <EnrolmentBody value={value} id={id} />}
  </RecordFrame>
);

const InvoiceBody = ({ value }: { value: InvoiceRecord }) => (
  <>
    <div className="record-head">
      <p className="record-code">{invoiceTitle(value)}</p>
      <Standing items={[invoiceStanding(value)]} />
    </div>
    <div className="record-grid">
      <Section title="Amount">
        <p className="places-figure"><strong>{formatMoney(value.amountOwing)}</strong> owing of {formatMoney(value.total)}</p>
      </Section>
      <Section title="Who and when">
        <dl className="facts">
          <Fact label="Billed to"><RecordLink entity="Contact" id={value.contactId}>{value.contactName}</RecordLink></Fact>
          <Fact label="Customer reference">{value.customerReference}</Fact>
          <Fact label="Date"><Day value={value.invoiceDate} /></Fact>
          <Fact label="Due"><Day value={value.dateDue} /></Fact>
          <Fact label="Source">{value.source}</Fact>
          <Fact label="Created by">{value.createdByUser}</Fact>
        </dl>
      </Section>
    </div>
    <Section title="Lines" count={value.invoiceLines.length}>
      {value.invoiceLines.length === 0 ? <p className="muted">This invoice has no lines.</p> : (
        <div className="roll">
          <table className="roll-table">
            <thead><tr><th scope="col">Item</th><th scope="col">For</th><th scope="col" className="figure">Quantity</th><th scope="col" className="figure">Total, with tax</th></tr></thead>
            <tbody>
              {value.invoiceLines.map(line => (
                <tr key={line.id}>
                  <td>{line.title}{line.description && <span className="detail">{line.description}</span>}</td>
                  <td className={line.courseName ? undefined : 'quiet'}>
                    {line.courseName ? <RecordLink entity="CourseClass" id={line.courseClassId}>{line.courseName}</RecordLink> : 'Not for a class'}
                  </td>
                  <td className="figure">{line.quantity}</td>
                  <td className="figure">{formatMoney(lineTotal(line))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
    {value.paymentPlans.length > 0 && (
      <Section title="Payments and due dates" count={value.paymentPlans.length}>
        <ul className="plain-list">
          {value.paymentPlans.map((plan, index) => (
            <li key={plan.id ?? `plan-${index}`}>
              <span><strong>{plan.type}</strong> <span className="muted"><Day value={plan.date} /></span></span>
              <span className="figure">{formatMoney(plan.amount)}</span>
            </li>
          ))}
        </ul>
      </Section>
    )}
  </>
);

export const InvoiceRecordPage = () => (
  <RecordFrame<InvoiceRecord> noun="invoice" load={getInvoice} title={record => record.contactName ?? invoiceTitle(record)}>
    {value => <InvoiceBody value={value} />}
  </RecordFrame>
);
