import { FUNCTIONS } from '../registry';
import { LIST_ENTITY } from '../registry/functions.access';
import { filtersFromLegacyPath, usualFilters, type FilterGroup } from './filters';
import { FILTERS } from './filters.data';

/**
 * Lists rebuilt in this client. One screen draws all of them. The title, the record type and the existing-screen
 * address come from the registry; the filters come from the existing client (filters.data.ts).
 *
 * Search fields, by record type, must be stored text fields the server can search. A column shown in a list is not
 * always one: the class column 'uniqueCode' is refused, and a text search on a number field ('invoiceNumber') makes
 * the server fail. Every field below was accepted by release 124.2.2 on the Gippsland demo. Check on a real server
 * before adding one.
 */
const SEARCH: Readonly<Record<string, { fields: readonly string[]; hint: string }>> = {
  CourseClass: { fields: ['course.name', 'course.code', 'code'], hint: 'course name, course code or class code' },
  Course: { fields: ['name', 'code'], hint: 'course name or code' },
  Faculty: { fields: ['name', 'code'], hint: 'faculty name or code' },
  Qualification: { fields: ['nationalCode', 'title'], hint: 'national code or title' },
  Module: { fields: ['nationalCode', 'title'], hint: 'national code or title' },
  Enrolment: { fields: ['student.contact.firstName', 'student.contact.lastName', 'courseClass.course.name', 'courseClass.course.code'], hint: 'student name, course name or course code' },
  Application: { fields: ['student.contact.firstName', 'student.contact.lastName', 'course.name'], hint: 'student name or course name' },
  WaitingList: { fields: ['student.contact.firstName', 'student.contact.lastName', 'course.name', 'course.code'], hint: 'student name, course name or course code' },
  Contact: { fields: ['firstName', 'lastName', 'email'], hint: 'first name, last name or email' },
  Document: { fields: ['name'], hint: 'document name' },
  Audit: { fields: [], hint: '' },
  Message: { fields: ['emailSubject', 'contact.firstName', 'contact.lastName'], hint: 'subject or recipient name' },
  Site: { fields: ['name', 'suburb', 'postcode'], hint: 'site name, suburb or postcode' },
  Room: { fields: ['name', 'site.name'], hint: 'room or site name' },
  Assessment: { fields: ['code', 'name'], hint: 'assessment code or name' },
  AssessmentSubmission: { fields: [], hint: '' },
  Outcome: { fields: ['enrolment.courseClass.course.name', 'module.title'], hint: 'course name or unit title' },
  Certificate: { fields: ['student.contact.firstName', 'student.contact.lastName', 'qualification.nationalCode', 'qualification.title'], hint: 'student name or qualification' },
  Survey: { fields: ['enrolment.courseClass.course.name'], hint: 'course name' },
  PriorLearning: { fields: ['title', 'student.contact.firstName', 'student.contact.lastName'], hint: 'title or student name' },
  AbstractInvoice: { fields: ['contact.firstName', 'contact.lastName', 'description'], hint: 'contact name or description' },
  PaymentIn: { fields: ['payer.lastName', 'paymentMethod.name'], hint: 'payer last name or payment method' },
  PaymentOut: { fields: ['payee.lastName', 'paymentMethod.name'], hint: 'payee last name or payment method' },
  Banking: { fields: ['adminSite.name', 'createdBy.login'], hint: 'site or the person who created it' },
  Account: { fields: ['accountCode', 'description'], hint: 'account code or description' },
  AccountTransaction: { fields: ['account.accountCode', 'account.description', 'description'], hint: 'account code or description' },
  Payslip: { fields: ['contact.firstName', 'contact.lastName'], hint: 'tutor name' },
  CorporatePass: { fields: ['contact.firstName', 'contact.lastName'], hint: 'contact name' },
  Discount: { fields: ['name', 'code'], hint: 'discount name or code' },
  Lead: { fields: ['customer.lastName'], hint: 'customer last name' },
  ArticleProduct: { fields: ['name', 'sku'], hint: 'product name or SKU' },
  MembershipProduct: { fields: ['name', 'sku'], hint: 'membership name or SKU' },
  VoucherProduct: { fields: ['name', 'sku'], hint: 'voucher name or SKU' },
  ProductItem: { fields: ['product.name', 'product.sku', 'contact.firstName', 'contact.lastName'], hint: 'item name, SKU or buyer name' }
};

// Record types whose single record has been rebuilt here. The rest open the existing record screen.
const RECORDS_HERE = new Set(['CourseClass', 'Course', 'Contact', 'Enrolment', 'AbstractInvoice', 'Application', 'WaitingList', 'PaymentIn', 'Site', 'Room',
  'Qualification', 'Module', 'Message', 'Outcome', 'PaymentOut', 'Banking', 'Account', 'AccountTransaction', 'CorporatePass', 'VoucherProduct', 'ProductItem',
  'Faculty', 'Discount', 'ArticleProduct', 'MembershipProduct', 'Assessment', 'AssessmentSubmission', 'Lead', 'PriorLearning', 'Certificate', 'Payslip', 'Survey', 'Document', 'Audit']);

// A different kind of screen that happens to be built on a contact list; it is rebuilt with Compliance.
const NOT_A_PLAIN_LIST = new Set(['vetReporting']);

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
  /** The list's built-in filters, in groups, and the ones it starts with. */
  filterGroups: readonly FilterGroup[];
  startingFilters: readonly string[];
  /** True when one record of this list opens as a page of this client. */
  recordHere: boolean;
}

export const LISTS: readonly ListDefinition[] = FUNCTIONS.flatMap(entry => {
  const entity = LIST_ENTITY[entry.key];
  const search = entity ? SEARCH[entity] : undefined;
  if (!search || !entity || NOT_A_PLAIN_LIST.has(entry.key)) return [];
  const filterGroups = FILTERS[entity] ?? [];
  const [path = entry.legacyPath] = entry.legacyPath.split('?');
  return [{
    key: entry.key, title: entry.title, entity,
    searchAttributes: search.fields, searchHint: search.hint ? `Search by ${search.hint}` : '',
    legacyListPath: entry.legacyPath, legacyRecordPath: `${path}/`,
    filterGroups,
    // A function such as Students opens the contact list with its own filters; the rest start as the existing screen does.
    startingFilters: filtersFromLegacyPath(entry.legacyPath, filterGroups) ?? usualFilters(filterGroups),
    recordHere: RECORDS_HERE.has(entity)
  }];
});

export const listByKey = (key: string): ListDefinition | undefined => LISTS.find(list => list.key === key);

/** The rebuilt list, if any, that a function on the menu opens. */
export const listForFunction = (functionKey: string): ListDefinition | undefined => listByKey(functionKey);

/** Where one record of a list opens: its page here if it has one, otherwise the existing screen. */
export const recordAddress = (list: ListDefinition, id: string): string =>
  list.recordHere ? `/list/${list.key}/${encodeURIComponent(id)}` : `${list.legacyRecordPath}${encodeURIComponent(id)}`;
