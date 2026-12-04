import { FUNCTIONS } from '../registry';
import { LIST_ENTITY } from '../registry/functions.access';

/**
 * Lists rebuilt in this client. One screen draws all of them; a list is switched on by an entry here, not by new
 * screen code. The title, the record type and the existing-screen address all come from the registry.
 *
 * Search fields must be stored text fields the server can search. A column shown in a list is not always one:
 * the class column 'uniqueCode' is refused, and a text search on a number field ('invoiceNumber') makes the
 * server fail. Every field below was accepted by release 124.2.2 on the Gippsland demo. Check on a real
 * server before adding one.
 *
 * Not switched on yet: functions whose existing screen opens with a filter applied (Students, Tutors, Companies,
 * Quotes, Traineeships, Units of competency, the sold-item lists). They wait for filters, so that a list here
 * never shows a different set of records from the screen it replaces.
 */
const SEARCH: Readonly<Record<string, { fields: readonly string[]; hint: string }>> = {
  classes: { fields: ['course.name', 'course.code', 'code'], hint: 'course name, course code or class code' },
  courses: { fields: ['name', 'code'], hint: 'course name or code' },
  faculties: { fields: ['name', 'code'], hint: 'faculty name or code' },
  qualifications: { fields: ['nationalCode', 'title'], hint: 'national code or title' },
  enrolments: { fields: ['student.contact.firstName', 'student.contact.lastName', 'courseClass.course.name', 'courseClass.course.code'], hint: 'student name, course name or course code' },
  applications: { fields: ['student.contact.firstName', 'student.contact.lastName', 'course.name'], hint: 'student name or course name' },
  waitingLists: { fields: ['student.contact.firstName', 'student.contact.lastName', 'course.name', 'course.code'], hint: 'student name, course name or course code' },
  contacts: { fields: ['firstName', 'lastName', 'email'], hint: 'first name, last name or email' },
  documents: { fields: ['name'], hint: 'document name' },
  messages: { fields: ['emailSubject', 'contact.firstName', 'contact.lastName'], hint: 'subject or recipient name' },
  sites: { fields: ['name', 'suburb', 'postcode'], hint: 'site name, suburb or postcode' },
  rooms: { fields: ['name', 'site.name'], hint: 'room or site name' },
  assessmentTasks: { fields: ['code', 'name'], hint: 'assessment code or name' },
  assessmentSubmissions: { fields: [], hint: '' },
  outcomes: { fields: ['enrolment.courseClass.course.name', 'module.title'], hint: 'course name or unit title' },
  certificates: { fields: ['student.contact.firstName', 'student.contact.lastName', 'qualification.nationalCode', 'qualification.title'], hint: 'student name or qualification' },
  studentFeedback: { fields: ['enrolment.courseClass.course.name'], hint: 'course name' },
  priorLearnings: { fields: ['title', 'student.contact.firstName', 'student.contact.lastName'], hint: 'title or student name' },
  invoices: { fields: ['contact.firstName', 'contact.lastName', 'description'], hint: 'contact name or description' },
  paymentsIn: { fields: ['payer.lastName', 'paymentMethod.name'], hint: 'payer last name or payment method' },
  paymentsOut: { fields: ['payee.lastName', 'paymentMethod.name'], hint: 'payee last name or payment method' },
  bankingDeposits: { fields: ['adminSite.name', 'createdBy.login'], hint: 'site or the person who created it' },
  accounts: { fields: ['accountCode', 'description'], hint: 'account code or description' },
  transactions: { fields: ['account.accountCode', 'account.description', 'description'], hint: 'account code or description' },
  tutorPay: { fields: ['contact.firstName', 'contact.lastName'], hint: 'tutor name' },
  corporatePass: { fields: ['contact.firstName', 'contact.lastName'], hint: 'contact name' },
  discounts: { fields: ['name', 'code'], hint: 'discount name or code' },
  leads: { fields: ['customer.lastName'], hint: 'customer last name' },
  products: { fields: ['name', 'sku'], hint: 'product name or SKU' },
  memberships: { fields: ['name', 'sku'], hint: 'membership name or SKU' },
  sales: { fields: ['product.name', 'product.sku', 'contact.firstName', 'contact.lastName'], hint: 'item name, SKU or buyer name' }
};

export interface ListDefinition {
  /** Address of the list in this client: /list/<key>. The same key as the function in the registry. */
  key: string;
  title: string;
  /** Record type name used by the server's list service. */
  entity: string;
  /** Fields the search box looks in. None means the list has no search box yet. */
  searchAttributes: readonly string[];
  searchHint: string;
  /** Existing-client address of the list, and of one record (the record id is appended). */
  legacyListPath: string;
  legacyRecordPath: string;
}

export const LISTS: readonly ListDefinition[] = FUNCTIONS.flatMap(entry => {
  const search = SEARCH[entry.key];
  const entity = LIST_ENTITY[entry.key];
  // A list is only offered where the existing screen opens unfiltered, so both show the same records.
  if (!search || !entity || entry.legacyPath.includes('?')) return [];
  return [{
    key: entry.key, title: entry.title, entity,
    searchAttributes: search.fields, searchHint: search.hint ? `Search by ${search.hint}` : '',
    legacyListPath: entry.legacyPath, legacyRecordPath: `${entry.legacyPath}/`
  }];
});

export const listByKey = (key: string): ListDefinition | undefined => LISTS.find(list => list.key === key);

/** The rebuilt list, if any, that a function on the menu opens. */
export const listForFunction = (functionKey: string): ListDefinition | undefined => listByKey(functionKey);
