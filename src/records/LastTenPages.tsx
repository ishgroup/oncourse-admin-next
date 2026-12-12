import { tidyNote } from '../lists/rules';
import { EditFields } from '../save/EditFields';
import { saveWhole, wholePath, type Whole } from '../save/save';
import { useMayChange } from '../save/useMayChange';
import { LEAD_FIELDS, leadWarning } from './leadEdit';
import { useState } from 'react';
import {
  getArticleProduct, getAssessment, getCertificate, getDiscount, getFaculty, getLead, getMembershipProduct, getPayslip, getPriorLearning, getSubmission,
  type AssessmentRecord, type CertificateRecord, type DiscountRecord, type FacultyRecord, type LeadRecord, type PayslipRecord, type PriorLearningRecord,
  type ProductRecord, type SubmissionRecord
} from '../api/records';
import { formatMoney } from '../lists/rules';
import { Day, Fact, RecordFrame, RecordLink, RelatedList, Section, Standing, When } from './kit';
import { CertificateRevoke } from './CertificateRevoke';
import { CertificatePeek, OutcomePeek } from './Peeks';
import { certificateStanding, certificateTitle, discountAmount, discountWindow, membershipLength, outcomeStanding, payslipTotal, productStanding, safeWebAddress, submissionStanding } from './recordRules';

const onWeb = (shown: boolean) => ({ label: shown ? 'Shown on the website' : 'Not shown on the website', tone: shown ? 'ok' as const : 'off' as const });
const names = (items: readonly (string | null)[]) => items.filter(Boolean).join(', ');

export const FacultyRecordPage = () => (
  <RecordFrame<FacultyRecord> noun="faculty" load={getFaculty} title={record => record.name ?? 'Faculty'}>
    {value => (
      <>
        <div className="record-head">
          <p className="record-code">{value.code}</p>
          <Standing items={[onWeb(value.isShownOnWeb)]} />
        </div>
        {(value.shortWebDescription || value.webDescription) && (
          <Section title="How the website describes it">
            {value.shortWebDescription && <p className="note">{value.shortWebDescription}</p>}
            {value.webDescription && <p className="note">{value.webDescription}</p>}
          </Section>
        )}
        <RelatedList title="Courses in this faculty" entity="Course" search={`faculty.id == ${value.id}`} empty="No course belongs to this faculty yet." recordKey={`faculty/${value.id}`} />
      </>
    )}
  </RecordFrame>
);

export const DiscountRecordPage = () => (
  <RecordFrame<DiscountRecord> noun="discount" load={getDiscount} title={record => record.name ?? 'Discount'}>
    {value => (
      <>
        <div className="record-head">
          <Standing items={[
            { label: value.code ? 'Needs a promotional code' : 'Applied without a code', tone: 'off' },
            { label: value.hideOnWeb ? 'Hidden on the website' : 'Advertised on the website', tone: value.hideOnWeb ? 'off' : 'ok' },
            ...(value.addByDefault ? [{ label: 'Offered on new classes', tone: 'off' as const }] : [])
          ]} />
        </div>
        <div className="record-grid">
          <Section title="What it takes off">
            <p className="places-figure"><strong>{discountAmount(value)}</strong></p>
            {value.description && <p className="note">{value.description}</p>}
          </Section>
          <Section title="When and where it applies">
            <dl className="facts">
              <Fact label="Valid">{discountWindow(value)}</Fact>
              <Fact label="Available">{value.availableFor}</Fact>
              <Fact label="Promotional code">{value.code}</Fact>
              <Fact label="Smallest group">{value.minEnrolments && value.minEnrolments > 1 ? `${value.minEnrolments} enrolments on one invoice` : null}</Fact>
            </dl>
          </Section>
        </div>
        <Section title="Who can use it">
          {value.discountConcessionTypes.length + value.discountMemberships.length === 0
            ? <p className="muted">Anyone enrolling. It is not limited to a concession or a membership.</p>
            : (
              <dl className="facts">
                <Fact label="Concessions">{names(value.discountConcessionTypes.map(type => type.name))}</Fact>
                <Fact label="Memberships">{names(value.discountMemberships.map(membership => membership.productName))}</Fact>
              </dl>
            )}
        </Section>
        <Section title="Classes it is offered on" count={value.discountCourseClasses.length}>
          {value.discountCourseClasses.length === 0 ? <p className="muted">It is not attached to any class yet.</p> : (
            <ul className="plain-list">
              {value.discountCourseClasses.map(item => <li key={item.id}><RecordLink entity="CourseClass" id={item.id}>{item.name}</RecordLink> <span className="quiet">{item.code}</span></li>)}
            </ul>
          )}
        </Section>
      </>
    )}
  </RecordFrame>
);

const ProductBody = ({ value, membership }: { value: ProductRecord; membership: boolean }) => (
  <>
    <div className="record-head">
      <p className="record-code">{value.code}</p>
      <Standing items={[productStanding(value)]} />
    </div>
    <div className="record-grid">
      <Section title="Price">
        <p className="places-figure"><strong>{formatMoney(value.totalFee ?? 0)}</strong> including tax</p>
        <dl className="facts"><Fact label="Before tax">{value.feeExTax === null ? null : formatMoney(value.feeExTax)}</Fact></dl>
      </Section>
      {membership && (
        <Section title="How long it lasts">
          <p>{membershipLength(value) ?? <span className="quiet">Not set</span>}</p>
        </Section>
      )}
    </div>
    {value.description && <Section title="Description"><p className="note">{value.description}</p></Section>}
    <RelatedList title={membership ? 'Members' : 'Sales'} entity="ProductItem" search={`product.id == ${value.id}`} empty={membership ? 'Nobody holds this membership yet.' : 'This product has not been sold yet.'} recordKey={`product/${value.id}`} />
  </>
);

export const ArticleProductRecordPage = () => (
  <RecordFrame<ProductRecord> noun="product" load={getArticleProduct} title={record => record.name ?? 'Product'}>
    {value => <ProductBody value={value} membership={false} />}
  </RecordFrame>
);

export const MembershipProductRecordPage = () => (
  <RecordFrame<ProductRecord> noun="membership" load={getMembershipProduct} title={record => record.name ?? 'Membership'}>
    {value => <ProductBody value={value} membership />}
  </RecordFrame>
);

export const AssessmentRecordPage = () => (
  <RecordFrame<AssessmentRecord> noun="assessment task" load={getAssessment} title={record => record.name ?? 'Assessment task'}>
    {value => (
      <>
        <div className="record-head">
          <p className="record-code">{value.code}</p>
          <Standing items={[{ label: value.active ? 'In use' : 'Retired', tone: value.active ? 'ok' : 'off' }]} />
        </div>
        {value.description && <Section title="What students are asked to do"><p className="note">{value.description}</p></Section>}
        <RelatedList title="Submissions" entity="AssessmentSubmission" search={`assessmentClass.assessment.id == ${value.id}`} empty="No student has submitted this task yet." recordKey={`assessment/${value.id}`} />
      </>
    )}
  </RecordFrame>
);

export const SubmissionRecordPage = () => (
  <RecordFrame<SubmissionRecord> noun="submission" load={getSubmission} title={record => record.studentName ?? 'Submission'}>
    {value => (
      <>
        <div className="record-head">
          <p className="record-code">{value.assessment}</p>
          <Standing items={[submissionStanding(value)]} />
        </div>
        <div className="record-grid">
          <Section title="Who and what">
            <dl className="facts">
              <Fact label="Student"><RecordLink entity="Contact" id={value.studentId}>{value.studentName}</RecordLink></Fact>
              <Fact label="Task"><RecordLink entity="Assessment" id={value.assessmentId}>{value.assessment}</RecordLink></Fact>
              <Fact label="Class"><RecordLink entity="CourseClass" id={value.classId}>{value.courseClassName}</RecordLink></Fact>
              <Fact label="Enrolment"><RecordLink entity="Enrolment" id={value.enrolmentId}>Open the enrolment</RecordLink></Fact>
            </dl>
          </Section>
          <Section title="Marking">
            <dl className="facts">
              <Fact label="Submitted"><When value={value.submittedOn} /></Fact>
              <Fact label="Marked"><When value={value.markedOn} /></Fact>
              <Fact label="Marked by">{value.tutorName}</Fact>
              <Fact label="Grade">{value.grade}</Fact>
            </dl>
          </Section>
        </div>
      </>
    )}
  </RecordFrame>
);

const LeadBody = ({ value, replace }: { value: LeadRecord; replace: (next: LeadRecord) => void }) => {
  const path = wholePath('lead', value.id);
  const may = useMayChange(path);
  return (
      <>
        <div className="record-head">
          <Standing items={[{ label: value.status ?? 'No status', tone: /open/i.test(value.status ?? '') ? 'warn' : 'off' }]} />
        </div>
        <div className="record-grid">
          <Section title="The enquiry">
            <dl className="facts">
              <Fact label="From"><RecordLink entity="Contact" id={value.contactId}>{value.contactName}</RecordLink></Fact>
              <Fact label="Students">{value.studentCount}</Fact>
              <Fact label="Estimated value">{value.estimatedValue === null ? null : formatMoney(value.estimatedValue)}</Fact>
            </dl>
          </Section>
          <EditFields title="Follow-up" what="the lead" role="changing leads" record={value as unknown as Whole} fields={LEAD_FIELDS} may={may}
            confirm={() => leadWarning(value)} confirmLabel="Save and assign to me"
            save={(shown, changes) => saveWhole(path, shown, changes)} onSaved={now => replace(now as unknown as LeadRecord)}>
            <dl className="facts">
              <Fact label="Next action"><When value={value.nextActionOn} /></Fact>
              <Fact label="Assigned to">{value.assignTo}</Fact>
            </dl>
          </EditFields>
        </div>
        <Section title="Interested in" count={value.relatedSellables.length}>
          {value.relatedSellables.length === 0 ? <p className="muted">No course or product is recorded against this lead.</p> : (
            <ul className="plain-list">
              {value.relatedSellables.map(item => <li key={`${item.type}/${item.id}`}>{item.name} <span className="quiet">{[item.type, item.code].filter(Boolean).join(' · ')}</span></li>)}
            </ul>
          )}
        </Section>
        {tidyNote(value.studentNotes) && <Section title="What they asked for"><p className="note">{tidyNote(value.studentNotes)}</p></Section>}
      </>
  );
};

export const LeadRecordPage = () => (
  <RecordFrame<LeadRecord> noun="lead" load={getLead} title={record => record.contactName ?? 'Lead'}>
    {(value, _id, replace) => <LeadBody value={value} replace={replace} />}
  </RecordFrame>
);

export const PriorLearningRecordPage = () => (
  <RecordFrame<PriorLearningRecord> noun="prior learning record" load={getPriorLearning} title={record => record.title ?? 'Prior learning'}>
    {value => (
      <>
        <div className="record-grid">
          <Section title="Who and where">
            <dl className="facts">
              <Fact label="Student"><RecordLink entity="Contact" id={value.contactId}>{value.contactName}</RecordLink></Fact>
              <Fact label="Reference">{value.externalReference}</Fact>
            </dl>
          </Section>
          <Section title="Towards">
            <p><RecordLink entity="Qualification" id={value.qualificationId}>{[value.qualificationNationalCode, value.qualificationLevel, value.qualificationName].filter(Boolean).join(' ') || <span className="quiet">No qualification</span>}</RecordLink></p>
          </Section>
        </div>
        <Section title="Units recognised" count={value.outcomes.length}>
          {value.outcomes.length === 0 ? <p className="muted">No unit has been recorded yet.</p> : (
            <div className="roll">
              <table className="roll-table">
                <thead><tr><th scope="col">Unit</th><th scope="col">Result</th></tr></thead>
                <tbody>
                  {value.outcomes.map(outcome => (
                    <tr key={outcome.id}>
                      <td><RecordLink entity="Outcome" id={outcome.id}>{[outcome.moduleCode, outcome.moduleName].filter(Boolean).join(' ') || 'Outcome'}</RecordLink></td>
                      <td>{outcomeStanding(outcome).label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        {tidyNote(value.notes) && <Section title="Notes"><p className="note">{tidyNote(value.notes)}</p></Section>}
      </>
    )}
  </RecordFrame>
);

const CertificateBody = ({ loaded }: { loaded: CertificateRecord }) => {
  // The certificate as it stands now: what was loaded, or what the server holds after a change made here.
  const [value, setValue] = useState(loaded);
  const [justRevoked, setJustRevoked] = useState(false);
  return (
    <>
      {justRevoked && <p className="saved-note" role="status">Certificate revoked.</p>}
      <div className="record-head">
        <p className="record-code">{certificateTitle(value)}</p>
        <Standing items={[certificateStanding(value)]} />
      </div>
      <div className="record-grid">
        <Section title="Who and what">
          <dl className="facts">
            <Fact label="Student"><RecordLink entity="Contact" id={value.studentContactId}>{value.studentName}</RecordLink></Fact>
            <Fact label="Qualification"><RecordLink entity="Qualification" id={value.qualificationId}>{[value.nationalCode, value.title].filter(Boolean).join(' ')}</RecordLink></Fact>
            <Fact label="Certificate number">{value.number}</Fact>
            <Fact label="Suburb printed on it">{value.studentSuburb}</Fact>
          </dl>
        </Section>
        <Section title="Dates">
          <dl className="facts">
            <Fact label="Awarded"><Day value={value.awardedOn} /></Fact>
            <Fact label="Issued"><Day value={value.issuedOn} /></Fact>
            <Fact label="Printed"><Day value={value.printedOn} /></Fact>
            <Fact label="Expires"><Day value={value.expiryDate} /></Fact>
            {value.revokedOn && <Fact label="Revoked"><Day value={value.revokedOn} /></Fact>}
          </dl>
        </Section>
      </div>
      <RelatedList title="Units on this certificate" entity="Outcome" search={`certificateOutcomes.certificate.id == ${value.id}`} empty="No unit is listed on this certificate." recordKey={`certificate/${value.id}`} known={[value.studentName]} peek={id => <OutcomePeek id={id} />} />
      <Section title="Checking it is genuine">
        {value.revokedOn
          ? <p className="muted">This certificate is revoked. Its verification page no longer confirms it.</p>
          : safeWebAddress(value.portalLink)
          ? <p>Anyone given this address can confirm the certificate: <a href={safeWebAddress(value.portalLink)} rel="noreferrer" target="_blank">Open the verification page</a></p>
          : <p className="muted">This certificate has no verification page yet. One is made when it is printed.</p>}
      </Section>
      <RelatedList title="Other certificates for this student" entity="Certificate" search={`student.contact.id == ${value.studentContactId ?? 0} and id != ${value.id}`} empty="No other certificates." recordKey={`certificate-student/${value.id}`} known={[value.studentName]} peek={id => <CertificatePeek id={id} />} />
      {tidyNote(value.publicNotes) && <Section title="Printed on the certificate"><p className="note">{tidyNote(value.publicNotes)}</p></Section>}
      {tidyNote(value.privateNotes) && <Section title="Staff notes"><p className="note">{tidyNote(value.privateNotes)}</p></Section>}
      <CertificateRevoke value={value} onRevoked={now => { setValue(now); setJustRevoked(true); }} />
    </>
  );
};

export const CertificateRecordPage = () => (
  <RecordFrame<CertificateRecord> noun="certificate" load={getCertificate} title={record => record.studentName ?? 'Certificate'}>
    {value => <CertificateBody loaded={value} />}
  </RecordFrame>
);

export const PayslipRecordPage = () => (
  <RecordFrame<PayslipRecord> noun="tutor pay record" load={getPayslip} title={record => record.tutorFullName ?? 'Tutor pay'}>
    {value => (
      <>
        <div className="record-head">
          <Standing items={[{ label: value.status ?? 'No status', tone: /paid|final/i.test(value.status ?? '') ? 'ok' : /new|hollow/i.test(value.status ?? '') ? 'warn' : 'off' }]} />
        </div>
        <div className="record-grid">
          <Section title="Total">
            <p className="places-figure"><strong>{formatMoney(payslipTotal(value))}</strong> across {value.paylines.length} {value.paylines.length === 1 ? 'line' : 'lines'}</p>
          </Section>
          <Section title="Who and how">
            <dl className="facts">
              <Fact label="Tutor"><RecordLink entity="Contact" id={value.tutorId}>{value.tutorFullName}</RecordLink></Fact>
              <Fact label="Paid as">{value.payType}</Fact>
            </dl>
          </Section>
        </div>
        <Section title="Pay lines" count={value.paylines.length}>
          {value.paylines.length === 0 ? <p className="muted">Nothing has been added to this pay record yet.</p> : (
            <div className="roll">
              <table className="roll-table">
                <thead><tr><th scope="col">For</th><th scope="col">Date</th><th scope="col" className="figure">Quantity</th><th scope="col" className="figure">Rate</th><th scope="col" className="figure">Amount</th></tr></thead>
                <tbody>
                  {value.paylines.map(line => (
                    <tr key={line.id}>
                      <td>{line.description}{line.className && <span className="quiet"> {line.className}</span>}</td>
                      <td><Day value={line.dateFor} /></td>
                      <td className="figure">{line.quantity ?? 1}</td>
                      <td className="figure">{formatMoney(line.value ?? 0)}</td>
                      <td className="figure">{formatMoney((line.quantity ?? 1) * (line.value ?? 0))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        {tidyNote(value.publicNotes) && <Section title="Notes the tutor sees"><p className="note">{tidyNote(value.publicNotes)}</p></Section>}
        {tidyNote(value.privateNotes) && <Section title="Staff notes"><p className="note">{tidyNote(value.privateNotes)}</p></Section>}
      </>
    )}
  </RecordFrame>
);
