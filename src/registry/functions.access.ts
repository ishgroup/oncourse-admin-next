// The record type behind each function that opens a list in the existing client
// (taken from that client's list screens at release 124.2.2). A function is hidden
// when the server says the user may not list that record type. Functions not named
// here are always shown; the server still refuses anything the user may not do.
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
  paymentsIn: 'PaymentIn', paymentsOut: 'PaymentOut', bankingDeposits: 'Banking',
  accounts: 'Account', transactions: 'AccountTransaction', tutorPay: 'Payslip', corporatePass: 'CorporatePass',
  discounts: 'Discount', voucherTypes: 'VoucherProduct', memberships: 'MembershipProduct', products: 'ArticleProduct',
  sales: 'ProductItem', productSales: 'ProductItem', voucherSales: 'ProductItem', membershipSales: 'ProductItem',
  leads: 'Lead',
  // The audit log is a list like any other: who did what to which record, and when.
  auditLogging: 'Audit'
};
