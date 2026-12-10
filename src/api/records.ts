import { apiRequest } from './http';
import { withRetry } from './retry';

// Single records as the existing services return them (release 124.2.2). Only the fields this client reads are
// named. In particular the contact service also returns a tax file number and equity details (disability,
// indigenous status and the like); this client does not read or show them.

export interface CourseRecord {
  id: number;
  name: string;
  code: string;
  status: string;
  enrolmentType: string | null;
  allowWaitingLists: boolean;
  isVET: boolean;
  isTraineeship: boolean;
  qualNationalCode: string | null;
  qualTitle: string | null;
  qualLevel: string | null;
  fieldOfEducation: string | null;
  reportableHours: number | null;
  currentClassesCount: number;
  futureClasseCount: number;
  selfPacedclassesCount: number;
  unscheduledClasseCount: number;
  passedClasseCount: number;
  cancelledClassesCount: number;
  hybridClassesCount: number;
  studentWaitingListCount: number;
  modules: { id: number; nationalCode: string | null; title: string | null }[];
}

export interface ContactMoney {
  relatedEntityId: number | null;
  type: string;
  description: string | null;
  date: string | null;
  referenceNumber: string | null;
  status: string | null;
  owing: number | null;
  amount: number | null;
  balance: number | null;
}

export interface ContactRecord {
  id: number;
  isCompany: boolean;
  firstName: string | null;
  lastName: string | null;
  middleName: string | null;
  email: string | null;
  mobilePhone: string | null;
  homePhone: string | null;
  workPhone: string | null;
  street: string | null;
  suburb: string | null;
  state: string | null;
  postcode: string | null;
  birthDate: string | null;
  allowEmail: boolean;
  allowSms: boolean;
  allowPost: boolean;
  student: { studentNumber: number | null } | null;
  tutor: object | null;
  financialData: ContactMoney[];
}

export interface EnrolmentRecord {
  id: number;
  studentContactId: number;
  studentName: string;
  courseClassId: number;
  courseClassName: string;
  status: string;
  displayStatus: string;
  confirmationStatus: string | null;
  source: string | null;
  fundingSource: string | null;
  studyReason: string | null;
  attendanceType: string | null;
  invoicesCount: number;
  outcomesCount: number;
  createdOn: string | null;
}

export interface InvoiceLine {
  id: number;
  title: string | null;
  description: string | null;
  quantity: number | null;
  priceEachExTax: number | null;
  discountEachExTax: number | null;
  taxEach: number | null;
  finalPriceToPayIncTax: number | null;
  courseClassId: number | null;
  courseName: string | null;
  courseCode: string | null;
}

export interface InvoiceRecord {
  id: number;
  type: string;
  contactId: number | null;
  contactName: string | null;
  invoiceNumber: number | null;
  quoteNumber: number | null;
  customerReference: string | null;
  invoiceDate: string | null;
  dateDue: string | null;
  overdue: number | null;
  total: number | null;
  amountOwing: number | null;
  source: string | null;
  createdByUser: string | null;
  invoiceLines: InvoiceLine[];
  paymentPlans: { id: number | null; date: string | null; type: string; successful: boolean | null; amount: number | null; entityName: string | null }[];
}

export interface ApplicationRecord {
  id: number;
  contactId: number | null;
  studentName: string | null;
  courseId: number | null;
  courseName: string | null;
  applicationDate: string | null;
  status: string;
  source: string | null;
  feeOverride: number | null;
  enrolBy: string | null;
  createdBy: string | null;
  reason: string | null;
  createdOn: string | null;
}

export interface WaitingListRecord {
  id: number;
  contactId: number | null;
  studentName: string | null;
  courseId: number | null;
  courseName: string | null;
  studentCount: number | null;
  studentNotes: string | null;
  privateNotes: string | null;
  createdOn: string | null;
}

export interface PaymentInRecord {
  id: number;
  payerId: number | null;
  payerName: string | null;
  paymentInType: string | null;
  status: string;
  amount: number | null;
  accountInName: string | null;
  source: string | null;
  datePayed: string | null;
  dateBanked: string | null;
  createdBy: string | null;
  administrationCenterName: string | null;
  invoices: { id: number; dateDue: string | null; invoiceNumber: number | null; amountOwing: number | null; amount: number | null }[];
}

export interface RoomRecord {
  id: number;
  name: string;
  seatedCapacity: number | null;
  siteId: number | null;
  directions: string | null;
  facilities: string | null;
  virtualRoomUrl: string | null;
}

export interface SiteRecord {
  id: number;
  name: string;
  isAdministrationCentre: boolean;
  isVirtual: boolean;
  isShownOnWeb: boolean;
  street: string | null;
  suburb: string | null;
  state: string | null;
  postcode: string | null;
  country: { name: string | null } | null;
  timezone: string | null;
  drivingDirections: string | null;
  publicTransportDirections: string | null;
  specialInstructions: string | null;
  rooms: RoomRecord[];
}

export interface QualificationRecord {
  id: number;
  type: string | null;
  nationalCode: string | null;
  qualLevel: string | null;
  title: string | null;
  isOffered: boolean;
  fieldOfEducation: string | null;
  anzsco: string | null;
  nominalHours: number | null;
}

export interface ModuleRecord {
  id: number;
  type: string | null;
  nationalCode: string | null;
  title: string | null;
  isOffered: boolean;
  fieldOfEducation: string | null;
  nominalHours: number | null;
  creditPoints: number | null;
}

export interface MessageRecord {
  id: number;
  contactId: number | null;
  sentToContactFullname: string | null;
  subject: string | null;
  message: string | null;
  sms: string | null;
  postDescription: string | null;
  createdOn: string | null;
}

export interface OutcomeRecord {
  id: number;
  contactId: number | null;
  enrolmentId: number | null;
  studentName: string | null;
  moduleId?: number | null;
  moduleCode: string | null;
  moduleName: string | null;
  /** The dates reported for this outcome. Each is worked out from the class unless someone has set it by hand. */
  startDate: string | null;
  endDate: string | null;
  startDateOverridden?: boolean;
  endDateOverridden?: boolean;
  trainingPlanStartDate?: string | null;
  trainingPlanEndDate?: string | null;
  actualStartDate?: string | null;
  actualEndDate?: string | null;
  hoursAttended?: number | null;
  vetPurchasingContractID?: string | null;
  vetPurchasingContractScheduleID?: string | null;
  vetFundingSourceStateID?: string | null;
  specificProgramIdentifier?: string | null;
  printed?: boolean;
  reportableHours: number | null;
  deliveryMode: string | null;
  fundingSource: string | null;
  status: string | null;
  progression: { futureTimetable: number; notMarked: number; absent: number; attended: number; notReleased?: number; released?: number; submitted?: number; marked?: number } | null;
  isPriorLearning: boolean;
  hasCertificate: boolean;
}

export interface PaymentOutRecord {
  id: number;
  payeeId: number | null;
  payeeName: string | null;
  type: string | null;
  status: string;
  amount: number | null;
  datePayed: string | null;
  dateBanked: string | null;
  createdBy: string | null;
  privateNotes: string | null;
  invoices: { id: number; dateDue: string | null; invoiceNumber: number | null; amountOwing: number | null; amount: number | null }[];
}

export interface BankingRecord {
  id: number;
  settlementDate: string | null;
  adminSite: string | null;
  createdBy: string | null;
  reconciledStatus: string | null;
  payments: { id: number; contactId: number | null; contactName: string | null; paymentTypeName: string | null; paymentMethodName: string | null; amount: number | null; paymentDate: string | null; reconciled: boolean }[];
}

export interface AccountRecord {
  id: number;
  accountCode: string | null;
  description: string | null;
  isEnabled: boolean;
  type: string | null;
  isDefaultAccount: boolean;
}

export interface AccountTransactionRecord {
  id: number;
  fromAccount: number | null;
  toAccount: number | null;
  amount: number | null;
  transactionDate: string | null;
}

// The service also returns the pass's password. This client does not read or show it.
export interface CorporatePassRecord {
  id: number;
  contactId: number | null;
  contactFullName: string | null;
  expiryDate: string | null;
  invoiceEmail: string | null;
  paymentType: string | null;
  linkedSalables: { id: number; name: string | null; code: string | null; active: boolean; type: string | null }[];
}

export interface VoucherProductRecord {
  id: number;
  name: string | null;
  code: string | null;
  feeExTax: number | null;
  value: number | null;
  expiryDays: number | null;
  maxCoursesRedemption: number | null;
  status: string | null;
  description: string | null;
  soldVouchersCount: number | null;
  courses: { id: number; code: string | null; name: string | null }[];
}

// A sold product, membership or voucher. The service also returns a voucher's code, which works like money;
// this client does not read or show it.
export interface SaleRecord {
  id: number;
  productId: number | null;
  productType: string | null;
  productName: string | null;
  purchasedById: number | null;
  purchasedByName: string | null;
  purchasedOn: string | null;
  expiresOn: string | null;
  purchasePrice: number | null;
  status: string | null;
  valueRemaining: string | null;
  payments: { id: number; createdOn: string | null; source: string | null; invoiceNo: number | null; amount: number | null }[];
}

export interface FacultyRecord {
  id: number;
  name: string | null;
  code: string | null;
  webDescription: string | null;
  shortWebDescription: string | null;
  isShownOnWeb: boolean;
  relatedCourses: { id: number; name: string | null; code: string | null }[];
}

export interface DiscountRecord {
  id: number;
  name: string | null;
  discountType: string | null;
  discountValue: number | null;
  discountPercent: number | null;
  availableFor: string | null;
  code: string | null;
  validFrom: string | null;
  validFromOffset: number | null;
  validTo: string | null;
  validToOffset: number | null;
  hideOnWeb: boolean;
  description: string | null;
  addByDefault: boolean;
  minEnrolments: number | null;
  discountConcessionTypes: { id: number; name: string | null }[];
  discountMemberships: { productId: number; productName: string | null }[];
  discountCourseClasses: { id: number; name: string | null; code: string | null }[];
}

export interface ProductRecord {
  id: number;
  name: string | null;
  code: string | null;
  description: string | null;
  feeExTax: number | null;
  totalFee: number | null;
  status: string | null;
  expiryType?: string | null;
  expiryDays?: number | null;
}

export interface AssessmentRecord {
  id: number;
  code: string | null;
  name: string | null;
  active: boolean;
  description: string | null;
}

export interface SubmissionRecord {
  id: number;
  submittedOn: string | null;
  markedOn: string | null;
  tutorName: string | null;
  enrolmentId: number | null;
  studentId: number | null;
  studentName: string | null;
  classId: number | null;
  courseClassName: string | null;
  assessmentId: number | null;
  assessment: string | null;
  grade: number | null;
}

export interface LeadRecord {
  id: number;
  studentNotes: string | null;
  studentCount: number | null;
  contactId: number | null;
  contactName: string | null;
  estimatedValue: number | null;
  nextActionOn: string | null;
  status: string | null;
  assignToId: number | null;
  assignTo: string | null;
  relatedSellables: { id: number; name: string | null; code: string | null; type: string | null }[];
}

export interface PriorLearningRecord {
  id: number;
  title: string | null;
  externalReference: string | null;
  qualificationId: number | null;
  qualificationNationalCode: string | null;
  qualificationLevel: string | null;
  qualificationName: string | null;
  notes: string | null;
  contactId: number | null;
  contactName: string | null;
  outcomes: { id: number; moduleCode: string | null; moduleName: string | null; status: string | null }[];
}

// The service also returns the student's date of birth on a certificate. This client does not read or show it.
export interface CertificateRecord {
  id: number;
  studentContactId: number | null;
  studentName: string | null;
  studentSuburb?: string | null;
  /** The page anyone can open to check this certificate is genuine. */
  portalLink?: string | null;
  qualificationId: number | null;
  nationalCode: string | null;
  title: string | null;
  level: string | null;
  isQualification: boolean;
  awardedOn: string | null;
  issuedOn: string | null;
  printedOn: string | null;
  revokedOn: string | null;
  expiryDate: string | null;
  number: number | null;
  publicNotes: string | null;
  privateNotes: string | null;
  outcomes: { id: number; issueDate: string | null; code: string | null; name: string | null; status: string | null }[];
}

export interface PayslipRecord {
  id: number;
  status: string | null;
  payType: string | null;
  tutorId: number | null;
  tutorFullName: string | null;
  publicNotes: string | null;
  privateNotes: string | null;
  paylines: { id: number; dateFor: string | null; description: string | null; className: string | null; quantity: number | null; value: number | null }[];
}

export interface SurveyRecord {
  id: number;
  studentContactId: number | null;
  studentName: string | null;
  /** How likely the student is to recommend the college, 0 to 10. */
  netPromoterScore: number | null;
  venueScore: number | null;
  courseScore: number | null;
  tutorScore: number | null;
  visibility: string | null;
  testimonial: string | null;
  comment: string | null;
  siteId: number | null;
  siteName: string | null;
  roomId: number | null;
  roomName: string | null;
  classId: number | null;
  className: string | null;
  /** Tutor names by contact id. */
  tutors: Record<string, string> | null;
}

// The service also sends each version's file as data and a thumbnail. This client reads neither: a file is
// opened from its own address.
export interface DocumentRecord {
  id: number;
  name: string | null;
  description: string | null;
  added: string | null;
  access: string | null;
  shared: boolean;
  removed: boolean;
  attachedRecordsCount: number | null;
  versions: { id: number; added: string | null; current: boolean; createdBy: string | null; fileName: string | null; mimeType: string | null; size: string | null; url: string | null }[] | null;
  attachmentRelations: { entity: string | null; label: string | null; entityId: number | null }[] | null;
}

export interface AuditRecord {
  id: number;
  message: string | null;
  action: string | null;
  /** Who did it. Empty when onCourse did it itself, such as a script or the website. */
  systemUser: string | null;
  entityId: number | null;
  entityIdentifier: string | null;
  created: string | null;
}

const one = <T>(entity: string) => (id: string, signal?: AbortSignal) =>
  withRetry(() => apiRequest<T>(`/list/entity/${entity}/${encodeURIComponent(id)}`, { signal }));

export const getCourse = one<CourseRecord>('course');
export const getContact = one<ContactRecord>('contact');
export const getEnrolment = one<EnrolmentRecord>('enrolment');
export const getInvoice = one<InvoiceRecord>('invoice');
export const getApplication = one<ApplicationRecord>('application');
export const getWaitingList = one<WaitingListRecord>('waitingList');
export const getPaymentIn = one<PaymentInRecord>('paymentIn');
export const getSite = one<SiteRecord>('site');
export const getRoom = one<RoomRecord>('room');
export const getQualification = one<QualificationRecord>('qualification');
export const getModule = one<ModuleRecord>('module');
export const getMessage = one<MessageRecord>('message');
export const getOutcome = one<OutcomeRecord>('outcome');
export const getPaymentOut = one<PaymentOutRecord>('paymentOut');
export const getBanking = one<BankingRecord>('banking');
export const getAccount = one<AccountRecord>('account');
export const getAccountTransaction = one<AccountTransactionRecord>('accountTransaction');
export const getCorporatePass = one<CorporatePassRecord>('corporatepass');
export const getVoucherProduct = one<VoucherProductRecord>('voucherProduct');
export const getSale = one<SaleRecord>('sales');
export const getFaculty = one<FacultyRecord>('faculty');
export const getDiscount = one<DiscountRecord>('discount');
export const getArticleProduct = one<ProductRecord>('articleProduct');
export const getMembershipProduct = one<ProductRecord>('membershipProduct');
export const getAssessment = one<AssessmentRecord>('assessment');
export const getSubmission = one<SubmissionRecord>('assessmentSubmission');
export const getLead = one<LeadRecord>('lead');
export const getPriorLearning = one<PriorLearningRecord>('priorLearning');
export const getCertificate = one<CertificateRecord>('certificate');
export const getPayslip = one<PayslipRecord>('payslip');

/** The results an outcome can be given, in the server's own words and order. */
export const OUTCOME_RESULTS = [
  'Not set', 'Competency achieved/pass (20)', 'Competency not achieved/fail (30)', 'Withdrawn (40)', 'Incomplete due to RTO closure (41)',
  'RPL granted (51)', 'RPL not granted (52)', 'Credit Transfer (60)', 'Superseded subject (61)', 'Superseded Qualification (QLD 65)',
  'Did not start (NSW 66, SA @@)', 'Continuing enrolment (70)', 'Satisfactorily completed (81)', 'Withdrawn or not satisfactorily completed (82)',
  'Result not available (90)', 'Participating, but studies not finished (with evidence of Training) (WA 5)',
  'Participating, but studies not finished (With NO evidence of Training) (WA 55)', 'Recognition of Current Competencies (RCC) granted (WA:15)',
  'Recognition of Current Competencies (RCC) not granted (WA:16)', 'Provisionally competent off the job (apprentices only) (WA:8)',
  'Discontinued - no formal withdrawal (after some participation) (WA:11)', 'Not yet started (WA:105)'
] as const;

/**
 * Saves a new result for one outcome. The service takes the whole outcome, so the outcome is read afresh and
 * sent back exactly as it came with only the result changed: every field this client does not read goes back
 * untouched, and nothing held on screen from an earlier read can overwrite a newer value.
 */
export const setOutcomeResult = async (id: string, result: string, signal?: AbortSignal): Promise<void> => {
  const path = `/list/entity/outcome/${encodeURIComponent(id)}`;
  const current = await apiRequest<Record<string, unknown>>(path, { signal });
  await apiRequest<void>(path, { method: 'PUT', body: { ...current, status: result }, noAnswer: true, signal });
};

/**
 * Revokes one certificate. The server records today's date, and adds the reason, the date and who did it to the
 * top of the certificate's staff notes. There is no service to undo it.
 */
export const revokeCertificate = (id: number, reason: string, signal?: AbortSignal): Promise<void> =>
  apiRequest<void>('/list/entity/certificate/revoke', { method: 'POST', body: { ids: [id], revokeReason: reason }, noAnswer: true, signal });
export const getSurvey = one<SurveyRecord>('survey');
export const getDocument = one<DocumentRecord>('document');
export const getAudit = one<AuditRecord>('audit');
