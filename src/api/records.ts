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
