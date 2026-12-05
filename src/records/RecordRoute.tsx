import type { ReactElement } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { listByKey } from '../lists/definitions';
import { ClassRecordPage } from './ClassRecordPage';
import { ApplicationRecordPage, PaymentInRecordPage, RoomRecordPage, SiteRecordPage, WaitingListRecordPage } from './MoreRecordPages';
import { AccountRecordPage, AccountTransactionRecordPage, BankingRecordPage, CorporatePassRecordPage, MessageRecordPage, ModuleRecordPage, OutcomeRecordPage, PaymentOutRecordPage, QualificationRecordPage, SaleRecordPage, VoucherProductRecordPage } from './TrainingFinancePages';
import { ArticleProductRecordPage, AssessmentRecordPage, CertificateRecordPage, DiscountRecordPage, FacultyRecordPage, LeadRecordPage, MembershipProductRecordPage, PayslipRecordPage, PriorLearningRecordPage, SubmissionRecordPage } from './LastTenPages';
import { AuditRecordPage, DocumentRecordPage, SurveyRecordPage } from './FeedbackDocumentPages';
import { ContactRecordPage, CourseRecordPage, EnrolmentRecordPage, InvoiceRecordPage } from './OtherRecordPages';

/** The page for one record, by record type. Keep in step with RECORDS_HERE in lists/definitions.ts. */
export const RECORD_PAGES: Readonly<Record<string, () => ReactElement>> = {
  CourseClass: ClassRecordPage,
  Course: CourseRecordPage,
  Contact: ContactRecordPage,
  Enrolment: EnrolmentRecordPage,
  AbstractInvoice: InvoiceRecordPage,
  Application: ApplicationRecordPage,
  WaitingList: WaitingListRecordPage,
  PaymentIn: PaymentInRecordPage,
  Site: SiteRecordPage,
  Room: RoomRecordPage,
  Qualification: QualificationRecordPage,
  Module: ModuleRecordPage,
  Message: MessageRecordPage,
  Outcome: OutcomeRecordPage,
  PaymentOut: PaymentOutRecordPage,
  Banking: BankingRecordPage,
  Account: AccountRecordPage,
  AccountTransaction: AccountTransactionRecordPage,
  CorporatePass: CorporatePassRecordPage,
  VoucherProduct: VoucherProductRecordPage,
  ProductItem: SaleRecordPage,
  Faculty: FacultyRecordPage,
  Discount: DiscountRecordPage,
  ArticleProduct: ArticleProductRecordPage,
  MembershipProduct: MembershipProductRecordPage,
  Assessment: AssessmentRecordPage,
  AssessmentSubmission: SubmissionRecordPage,
  Lead: LeadRecordPage,
  PriorLearning: PriorLearningRecordPage,
  Certificate: CertificateRecordPage,
  Payslip: PayslipRecordPage,
  Survey: SurveyRecordPage,
  Document: DocumentRecordPage,
  Audit: AuditRecordPage
};

export const RecordRoute = () => {
  const { listKey = '', id = '' } = useParams();
  const Page = RECORD_PAGES[listByKey(listKey)?.entity ?? ''];
  // A new record, a new page: keyed so nothing from the last record lingers.
  return Page ? <Page key={`${listKey}/${id}`} /> : <Navigate to="/areas" replace />;
};
