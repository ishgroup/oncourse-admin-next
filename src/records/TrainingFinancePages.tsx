import { tidyNote } from '../lists/rules';
import { useState } from 'react';
import {
  getAccount, getAccountTransaction, getBanking, getCorporatePass, getMessage, getModule, getOutcome, getPaymentOut, getQualification, getSale, getVoucherProduct,
  type AccountRecord, type AccountTransactionRecord, type BankingRecord, type CorporatePassRecord, type MessageRecord, type ModuleRecord, type OutcomeRecord,
  type PaymentOutRecord, type QualificationRecord, type SaleRecord, type VoucherProductRecord
} from '../api/records';
import { formatMoney } from '../lists/rules';
import { Day, Fact, RecordFrame, RecordLink, RelatedList, Section, Standing, When } from './kit';
import { OutcomeResult } from './OutcomeResult';
import { CertificatePeek, OutcomePeek } from './Peeks';
import { accountKind, assessmentProgress, bankingTotals, dateSource, fundingIdentifiers, outcomeStanding, outcomeTitle, paymentStanding } from './recordRules';

const offered = (isOffered: boolean) => [{ label: isOffered ? 'Offered by this college' : 'Not offered by this college', tone: isOffered ? 'success' as const : 'neutral' as const }];

export const QualificationRecordPage = () => (
  <RecordFrame<QualificationRecord> noun="qualification" load={getQualification} title={record => record.title ?? 'Qualification'}>
    {value => (
      <>
        <div className="record-head">
          <p className="record-code">{value.nationalCode}</p>
          <Standing items={offered(value.isOffered)} />
        </div>
        <div className="record-grid">
          <Section title="What it is">
            <dl className="facts">
              <Fact label="Type">{value.type}</Fact>
              <Fact label="Level">{value.qualLevel}</Fact>
              <Fact label="Nominal hours">{value.nominalHours}</Fact>
            </dl>
          </Section>
          <Section title="Reporting">
            <dl className="facts">
              <Fact label="Field of education">{value.fieldOfEducation}</Fact>
              <Fact label="ANZSCO">{value.anzsco}</Fact>
            </dl>
          </Section>
        </div>
        <RelatedList title="Courses that lead to it" entity="Course" search={`qualification.id == ${value.id}`} empty="No course at this college leads to this qualification." recordKey={`qualification/${value.id}`} />
      </>
    )}
  </RecordFrame>
);

export const ModuleRecordPage = () => (
  <RecordFrame<ModuleRecord> noun="unit" load={getModule} title={record => record.title ?? 'Unit'}>
    {value => (
      <>
        <div className="record-head">
          <p className="record-code">{value.nationalCode}</p>
          <Standing items={offered(value.isOffered)} />
        </div>
        <div className="record-grid">
          <Section title="What it is">
            <dl className="facts">
              <Fact label="Type">{value.type}</Fact>
              <Fact label="Nominal hours">{value.nominalHours}</Fact>
              <Fact label="Credit points">{value.creditPoints}</Fact>
              <Fact label="Field of education">{value.fieldOfEducation}</Fact>
            </dl>
          </Section>
        </div>
        <RelatedList title="Outcomes for this unit" entity="Outcome" search={`module.id == ${value.id}`} empty="No student has an outcome for this unit." recordKey={`module/${value.id}`} known={[value.nationalCode, value.title]} peek={id => <OutcomePeek id={id} />} />
      </>
    )}
  </RecordFrame>
);

export const MessageRecordPage = () => (
  <RecordFrame<MessageRecord> noun="message" load={getMessage} title={record => record.subject ?? 'Message'}>
    {value => (
      <>
        <div className="record-grid">
          <Section title="Who and when">
            <dl className="facts">
              <Fact label="To"><RecordLink entity="Contact" id={value.contactId}>{value.sentToContactFullname}</RecordLink></Fact>
              <Fact label="Created"><When value={value.createdOn} /></Fact>
            </dl>
          </Section>
        </div>
        {value.message && <Section title="Email"><p className="note">{value.message}</p></Section>}
        {value.sms && <Section title="Text message"><p className="note">{value.sms}</p></Section>}
        {value.postDescription && <Section title="Post"><p className="note">{value.postDescription}</p></Section>}
        {!value.message && !value.sms && !value.postDescription && <p className="muted">This message has no content recorded.</p>}
      </>
    )}
  </RecordFrame>
);

const OutcomeBody = ({ value }: { value: OutcomeRecord }) => {
  // The result as it stands now: what was loaded, or what was just saved from this page.
  const [result, setResult] = useState(value.status);
  const progress = value.progression;
  const held = progress ? progress.attended + progress.absent + progress.notMarked : 0;
  const assessment = assessmentProgress(progress);
  const funding = fundingIdentifiers(value);
  return (
    <>
      <div className="record-head">
        <p className="record-code">{outcomeTitle(value)}</p>
        <Standing items={[outcomeStanding({ status: result }), ...(value.isPriorLearning ? [{ label: 'Prior learning', tone: 'neutral' as const }] : []), ...(value.hasCertificate ? [{ label: 'On a certificate', tone: 'success' as const }] : []), ...(value.printed ? [{ label: 'Printed', tone: 'success' as const }] : [])]} />
      </div>
      <div className="record-grid">
        <Section title="Who and what">
          <dl className="facts facts-one">
            <Fact label="Student"><RecordLink entity="Contact" id={value.contactId}>{value.studentName}</RecordLink></Fact>
            <Fact label="Unit">{value.moduleCode ? <RecordLink entity="Module" id={value.moduleId}>{value.moduleCode} {value.moduleName}</RecordLink> : null}</Fact>
            <Fact label="Enrolment">{value.enrolmentId === null ? (value.isPriorLearning ? 'None. This came from prior learning.' : null) : <RecordLink entity="Enrolment" id={value.enrolmentId}>Open the enrolment</RecordLink>}</Fact>
          </dl>
        </Section>
        <Section title="How it is reported">
          <dl className="facts">
            <Fact label="Delivery">{value.deliveryMode}</Fact>
            <Fact label="Reportable hours">{value.reportableHours}</Fact>
            <Fact label="Hours attended">{value.hoursAttended}</Fact>
            <Fact label="Funding source">{value.fundingSource}</Fact>
            {funding.map(item => <Fact key={item.label} label={item.label}>{item.value}</Fact>)}
          </dl>
        </Section>
      </div>

      <OutcomeResult value={value} result={result} onSaved={setResult} />

      <Section title="Dates">
        <div className="roll">
          <table className="roll-table">
            <thead><tr><th scope="col">Which</th><th scope="col">Starts</th><th scope="col">Ends</th><th scope="col">Where it comes from</th></tr></thead>
            <tbody>
              <tr><td><strong>Reported</strong></td><td><Day value={value.startDate} /></td><td><Day value={value.endDate} /></td><td>{value.startDateOverridden === value.endDateOverridden ? dateSource(value.startDateOverridden) : `Start: ${dateSource(value.startDateOverridden).toLowerCase()}. End: ${dateSource(value.endDateOverridden).toLowerCase()}.`}</td></tr>
              {(value.trainingPlanStartDate || value.trainingPlanEndDate) && <tr><td>Training plan</td><td><Day value={value.trainingPlanStartDate} /></td><td><Day value={value.trainingPlanEndDate} /></td><td>The sessions this unit is taught in</td></tr>}
              {(value.actualStartDate || value.actualEndDate) && <tr><td>Class</td><td><Day value={value.actualStartDate} /></td><td><Day value={value.actualEndDate} /></td><td>The first and last session of the class</td></tr>}
            </tbody>
          </table>
        </div>
      </Section>

      {progress && (
        <div className="record-grid">
          <Section title="Attendance so far">
            {held === 0 && progress.futureTimetable === 0 ? <p className="muted">No sessions are linked to this outcome.</p> : (
              <dl className="facts">
                <Fact label="Attended">{progress.attended}</Fact>
                <Fact label="Absent">{progress.absent}</Fact>
                <Fact label="Not marked">{progress.notMarked}</Fact>
                <Fact label="Still to come">{progress.futureTimetable}</Fact>
              </dl>
            )}
          </Section>
          <Section title="Assessment so far">
            {assessment ? <dl className="facts">{assessment.map(step => <Fact key={step.label} label={step.label}>{step.count}</Fact>)}</dl> : <p className="muted">No assessment tasks are linked to this outcome.</p>}
          </Section>
        </div>
      )}

      <RelatedList title="Certificates this is on" entity="Certificate" search={`certificateOutcomes.outcome.id == ${value.id}`} empty="This outcome is not on a certificate yet." recordKey={`outcome/${value.id}`} known={[value.studentName]} peek={id => <CertificatePeek id={id} />} />
    </>
  );
};

export const OutcomeRecordPage = () => (
  <RecordFrame<OutcomeRecord> noun="outcome" load={getOutcome} title={record => record.studentName ?? 'Outcome'}>
    {value => <OutcomeBody value={value} />}
  </RecordFrame>
);

export const PaymentOutRecordPage = () => (
  <RecordFrame<PaymentOutRecord> noun="payment" load={getPaymentOut} title={record => `Payment to ${record.payeeName ?? 'an unnamed payee'}`}>
    {value => (
      <>
        <div className="record-head">
          <Standing items={[{ ...paymentStanding(value), ...(value.status === 'Success' ? { label: 'Paid out' } : {}) }]} />
        </div>
        <div className="record-grid">
          <Section title="Amount">
            <p className="places-figure"><strong>{formatMoney(value.amount)}</strong> by {value.type ?? 'an unrecorded method'}</p>
          </Section>
          <Section title="Who and when">
            <dl className="facts">
              <Fact label="Paid to"><RecordLink entity="Contact" id={value.payeeId}>{value.payeeName}</RecordLink></Fact>
              <Fact label="Paid"><Day value={value.datePayed} /></Fact>
              <Fact label="Banked"><Day value={value.dateBanked} /></Fact>
              <Fact label="Made by">{value.createdBy}</Fact>
            </dl>
          </Section>
        </div>
        <Section title="Credit notes paid out" count={value.invoices.length}>
          {value.invoices.length === 0 ? <p className="muted">This payment is not against any credit note.</p> : (
            <div className="roll">
              <table className="roll-table">
                <thead><tr><th scope="col">Credit note</th><th scope="col" className="figure">Paid here</th></tr></thead>
                <tbody>
                  {value.invoices.map(invoice => (
                    <tr key={invoice.id}>
                      <td><RecordLink entity="AbstractInvoice" id={invoice.id}>Invoice {invoice.invoiceNumber}</RecordLink></td>
                      <td className="figure">{formatMoney(Math.abs(invoice.amount ?? 0))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        {tidyNote(value.privateNotes) && <Section title="Staff notes"><p className="note">{tidyNote(value.privateNotes)}</p></Section>}
      </>
    )}
  </RecordFrame>
);

const BankingBody = ({ value }: { value: BankingRecord }) => {
  const totals = bankingTotals(value);
  return (
    <>
      <div className="record-head">
        <Standing items={[{ label: value.reconciledStatus ?? 'Not reconciled', tone: /^(yes|reconciled|y)$/i.test(value.reconciledStatus ?? '') ? 'success' : 'neutral' }]} />
      </div>
      <div className="record-grid">
        <Section title="Amount">
          <p className="places-figure"><strong>{formatMoney(totals.total)}</strong> in {totals.count} {totals.count === 1 ? 'payment' : 'payments'}</p>
          <p className="muted">{formatMoney(totals.reconciled)} checked against the bank.</p>
        </Section>
        <Section title="Where and when">
          <dl className="facts">
            <Fact label="Settled"><Day value={value.settlementDate} /></Fact>
            <Fact label="Site">{value.adminSite}</Fact>
            <Fact label="Made by">{value.createdBy}</Fact>
          </dl>
        </Section>
      </div>
      <Section title="Payments in this deposit" count={value.payments.length}>
        {value.payments.length === 0 ? <p className="muted">This deposit has no payments.</p> : (
          <div className="roll">
            <table className="roll-table">
              <thead><tr><th scope="col">From or to</th><th scope="col">Kind</th><th scope="col">Method</th><th scope="col">Date</th><th scope="col" className="figure">Amount</th><th scope="col">Checked</th></tr></thead>
              <tbody>
                {value.payments.map(payment => (
                  <tr key={`${payment.paymentTypeName}/${payment.id}`}>
                    <td><RecordLink entity="Contact" id={payment.contactId}>{payment.contactName}</RecordLink></td>
                    <td>{payment.paymentTypeName}</td>
                    <td>{payment.paymentMethodName}</td>
                    <td><Day value={payment.paymentDate} /></td>
                    <td className="figure">{formatMoney(payment.amount)}</td>
                    <td className={payment.reconciled ? undefined : 'quiet'}>{payment.reconciled ? 'Yes' : 'Not yet'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
};

export const BankingRecordPage = () => (
  <RecordFrame<BankingRecord> noun="banking deposit" load={getBanking} title={() => 'Banking deposit'}>
    {value => <BankingBody value={value} />}
  </RecordFrame>
);

export const AccountRecordPage = () => (
  <RecordFrame<AccountRecord> noun="account" load={getAccount} title={record => record.description ?? 'Account'}>
    {value => (
      <>
        <div className="record-head">
          <p className="record-code">{value.accountCode}</p>
          <Standing items={[{ label: accountKind(value.type), tone: 'neutral' }, { label: value.isEnabled ? 'In use' : 'Disabled', tone: value.isEnabled ? 'success' : 'neutral' }, ...(value.isDefaultAccount ? [{ label: 'A default account', tone: 'neutral' as const }] : [])]} />
        </div>
        <RelatedList title="Transactions" entity="AccountTransaction" search={`account.id == ${value.id}`} empty="This account has no transactions." recordKey={`account/${value.id}`} />
      </>
    )}
  </RecordFrame>
);

export const AccountTransactionRecordPage = () => (
  <RecordFrame<AccountTransactionRecord> noun="transaction" load={getAccountTransaction} title={() => 'Transaction'}>
    {value => (
      <div className="record-grid">
        <Section title="Amount">
          <p className="places-figure"><strong>{formatMoney(value.amount)}</strong></p>
        </Section>
        <Section title="Where and when">
          <dl className="facts">
            <Fact label="Date"><Day value={value.transactionDate} /></Fact>
            <Fact label="From"><RecordLink entity="Account" id={value.fromAccount}>Open the account</RecordLink></Fact>
            <Fact label="To"><RecordLink entity="Account" id={value.toAccount}>Open the account</RecordLink></Fact>
          </dl>
        </Section>
      </div>
    )}
  </RecordFrame>
);

export const CorporatePassRecordPage = () => (
  <RecordFrame<CorporatePassRecord> noun="corporate pass" load={getCorporatePass} title={record => record.contactFullName ?? 'Corporate pass'}>
    {value => (
      <>
        <div className="record-grid">
          <Section title="Who holds it">
            <dl className="facts facts-one">
              <Fact label="Contact"><RecordLink entity="Contact" id={value.contactId}>{value.contactFullName}</RecordLink></Fact>
              <Fact label="Invoices go to">{value.invoiceEmail}</Fact>
            </dl>
          </Section>
          <Section title="How it works">
            <dl className="facts">
              <Fact label="Expires"><Day value={value.expiryDate} /></Fact>
              <Fact label="Payment">{value.paymentType}</Fact>
            </dl>
            {!value.expiryDate && <p className="muted">This pass does not expire.</p>}
          </Section>
        </div>
        <Section title="What it can be used for" count={value.linkedSalables.length}>
          {value.linkedSalables.length === 0 ? <p className="muted">This pass is not limited: it can be used for any class or product.</p> : (
            <div className="roll">
              <table className="roll-table">
                <thead><tr><th scope="col">Name</th><th scope="col">Code</th><th scope="col">Kind</th></tr></thead>
                <tbody>{value.linkedSalables.map(item => <tr key={`${item.type}/${item.id}`}><td>{item.name}</td><td>{item.code}</td><td>{item.type}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </Section>
        <p className="muted">The pass's password is not shown here. Use the existing screen to see or change it.</p>
      </>
    )}
  </RecordFrame>
);

export const VoucherProductRecordPage = () => (
  <RecordFrame<VoucherProductRecord> noun="voucher type" load={getVoucherProduct} title={record => record.name ?? 'Voucher type'}>
    {value => (
      <>
        <div className="record-head">
          <p className="record-code">{value.code}</p>
          <Standing items={[{ label: value.status ?? 'Status not set', tone: /can be purchased/i.test(value.status ?? '') ? 'success' : 'neutral' }]} />
        </div>
        <div className="record-grid">
          <Section title="Price and value">
            <dl className="facts">
              <Fact label="Price, before tax">{value.feeExTax === null ? null : formatMoney(value.feeExTax)}</Fact>
              <Fact label="Worth">{value.value === null ? null : formatMoney(value.value)}</Fact>
              <Fact label="Classes it can pay for">{value.maxCoursesRedemption}</Fact>
              <Fact label="Lasts, in days">{value.expiryDays}</Fact>
            </dl>
          </Section>
          <Section title="Sold">
            <p className="places-figure"><strong>{value.soldVouchersCount ?? 0}</strong> sold</p>
          </Section>
        </div>
        {value.description && <Section title="Description"><p className="note">{value.description}</p></Section>}
        <Section title="Courses it can be used for" count={value.courses.length}>
          {value.courses.length === 0 ? <p className="muted">It can be used for any course.</p> : (
            <ul className="plain-list">{value.courses.map(course => <li key={course.id}><RecordLink entity="Course" id={course.id}>{course.name}</RecordLink> <span className="quiet">{course.code}</span></li>)}</ul>
          )}
        </Section>
        <RelatedList title="Vouchers sold" entity="ProductItem" search={`product.id == ${value.id}`} empty="None of these has been sold." recordKey={`voucherProduct/${value.id}`} />
      </>
    )}
  </RecordFrame>
);

export const SaleRecordPage = () => (
  <RecordFrame<SaleRecord> noun="sale" load={getSale} title={record => record.productName ?? 'Sale'}>
    {value => (
      <>
        <div className="record-head">
          <p className="record-code">{value.productType}</p>
          <Standing items={[{ label: value.status ?? 'Status not set', tone: /active/i.test(value.status ?? '') ? 'success' : /cancel|expired|credited/i.test(value.status ?? '') ? 'attention' : 'neutral' }]} />
        </div>
        <div className="record-grid">
          <Section title="Amount">
            <p className="places-figure"><strong>{formatMoney(value.purchasePrice)}</strong> paid</p>
            {value.valueRemaining && <p className="muted">{value.valueRemaining} remaining.</p>}
          </Section>
          <Section title="Who and when">
            <dl className="facts">
              <Fact label="Bought by"><RecordLink entity="Contact" id={value.purchasedById}>{value.purchasedByName}</RecordLink></Fact>
              <Fact label="Bought"><Day value={value.purchasedOn} /></Fact>
              <Fact label="Expires"><Day value={value.expiresOn} /></Fact>
            </dl>
          </Section>
        </div>
        <Section title="Payments" count={value.payments.length}>
          {value.payments.length === 0 ? <p className="muted">No payment is recorded against this sale.</p> : (
            <div className="roll">
              <table className="roll-table">
                <thead><tr><th scope="col">Invoice</th><th scope="col">Date</th><th scope="col">Source</th><th scope="col" className="figure">Amount</th></tr></thead>
                <tbody>{value.payments.map(payment => <tr key={payment.id}><td>Invoice {payment.invoiceNo}</td><td><When value={payment.createdOn} /></td><td>{payment.source}</td><td className="figure">{formatMoney(payment.amount)}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </Section>
        {value.productType === 'Voucher' && <p className="muted">The voucher's code is not shown here. Use the existing screen to see it.</p>}
      </>
    )}
  </RecordFrame>
);
