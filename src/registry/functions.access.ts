// The record type behind each function that opens a list in the existing client
// (taken from that client's list screens at release 124.2.2). A function is hidden
// when the server says the user may not list that record type. Functions not named
// here or in FUNCTION_ACCESS below are always shown; the server still refuses anything the user may not do.
export const LIST_ENTITY: Readonly<Record<string, string>> = {
  classes: 'CourseClass', traineeships: 'CourseClass',
  courses: 'Course', traineeshipCourses: 'Course',
  faculties: 'Faculty', qualifications: 'Qualification', unitsOfCompetency: 'Module',
  enrolments: 'Enrolment', applications: 'Application', waitingLists: 'WaitingList',
  contacts: 'Contact', students: 'Contact', tutors: 'Contact', companies: 'Contact', vetReporting: 'Contact',
  messages: 'Message', documents: 'Document',
  sites: 'Site', rooms: 'Room',
  assessmentTasks: 'Assessment', assessmentSubmissions: 'AssessmentSubmission',
  outcomes: 'Outcome', certificates: 'Certificate', studentFeedback: 'Survey', priorLearnings: 'PriorLearning',
  invoices: 'AbstractInvoice', quotes: 'AbstractInvoice',
  paymentsIn: 'PaymentIn', paymentsOut: 'PaymentOut', bankingDeposits: 'Banking', depositBanking: 'Banking',
  accounts: 'Account', transactions: 'AccountTransaction', tutorPay: 'Payslip', corporatePass: 'CorporatePass',
  discounts: 'Discount', voucherTypes: 'VoucherProduct', memberships: 'MembershipProduct', products: 'ArticleProduct',
  sales: 'ProductItem', productSales: 'ProductItem', voucherSales: 'ProductItem', membershipSales: 'ProductItem',
  leads: 'Lead',
  importTemplates: 'Import',
  // The audit log is a list like any other: who did what to which record, and when.
  auditLogging: 'Audit'
};

/** One question for the server's own permission check: may this person call this path this way? */
export interface AccessAsk { path: string; method: 'GET' | 'POST' | 'PUT' | 'DELETE' }
const change = (path: string): AccessAsk => ({ path, method: 'POST' });
const read = (path: string): AccessAsk => ({ path, method: 'GET' });

/**
 * The functions that are not lists: settings, automation, security and the screens that run something. Each is
 * shown only when the server says the person may do what the screen is for. For a settings screen that is
 * changing it, since a settings screen a person can only look at is not something they may do. Paths are the
 * server's own (release 124.2.2), without the API root.
 *
 * Every rule was checked against the Gippsland demo on 13 December 2026 as a restricted role and matches what
 * the server then refuses. Where the server's answer for the change is always yes whatever the role (AVETMISS
 * export, data import), the rule asks about reading instead, which the role does control.
 *
 * Not here, and therefore always shown: Batch payment in (it needs enrolling, which has its own check),
 * Change my password, and the help links.
 */
export const FUNCTION_ACCESS: Readonly<Record<string, AccessAsk>> = {
  subjects: change('/tag/special'),
  holidays: change('/holiday'),
  timetable: read('/timetable/session'),
  finalisePeriod: change('/summaryextracts/finaliseperiod'),
  paymentTypes: change('/preference/payment/type'),
  taxTypes: change('/preference/tax'),
  tutorPayRates: change('/list/entity/definedTutorRole'),
  concessionTypes: change('/preference/concession/type'),
  websiteSetup: change('/preference'),
  exportAVETMISS8: read('/export/avetmiss8'),
  fundingContract: change('/preference/fundingcontract'),
  exportTemplates: change('/list/entity/exportTemplate'),
  PDFbackgrounds: change('/list/entity/reportOverlay'),
  PDFreports: change('/list/entity/report'),
  automation: change('/list/entity/script'),
  scripts: change('/list/entity/script'),
  messageTemplates: change('/list/entity/emailTemplate'),
  integrations: change('/integration'),
  contactRelationTypes: change('/preference/contact/relation/type'),
  sellableItemsRelationTypes: change('/preference/entity/relation/type'),
  customFields: change('/preference/field/type'),
  dataCollectionForms: change('/datacollection/form'),
  dataCollectionRules: change('/datacollection/rule'),
  tags: change('/tag'),
  checklists: change('/tag'),
  preferences: change('/preference'),
  security: read('/user')
};

/** Where an answer to one question is kept among the remembered answers. */
export const askKey = (ask: AccessAsk): string => `${ask.method} ${ask.path}`;
