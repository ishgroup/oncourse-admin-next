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
  moduleCode: string | null;
  moduleName: string | null;
  startDate: string | null;
  endDate: string | null;
  reportableHours: number | null;
  deliveryMode: string | null;
  fundingSource: string | null;
  status: string | null;
  progression: { futureTimetable: number; notMarked: number; absent: number; attended: number } | null;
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
