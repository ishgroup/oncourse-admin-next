/**
 * Lists rebuilt in this client. One screen draws all of them; a record type is added here, not coded.
 * Each row still opens the existing record screen until record pages are rebuilt.
 */
export interface ListDefinition {
  /** Address of the list in this client: /list/<key>. */
  key: string;
  title: string;
  /** Record type name used by the server's list service. */
  entity: string;
  /**
   * Fields the search box looks in. Each must be a stored field the server can search: a column shown
   * in the list is not always one (the class column 'uniqueCode' is refused). Check on a real server before adding.
   */
  searchAttributes: readonly string[];
  searchHint: string;
  /** Existing-client address of the list, and of one record (the record id is appended). */
  legacyListPath: string;
  legacyRecordPath: string;
}

export const LISTS: readonly ListDefinition[] = [
  {
    key: 'classes', title: 'Classes', entity: 'CourseClass',
    searchAttributes: ['course.name', 'course.code', 'code'], searchHint: 'Search by course name, course code or class code',
    legacyListPath: '/class', legacyRecordPath: '/class/'
  },
  {
    key: 'courses', title: 'Courses', entity: 'Course',
    searchAttributes: ['name', 'code'], searchHint: 'Search by course name or code',
    legacyListPath: '/course', legacyRecordPath: '/course/'
  },
  {
    key: 'contacts', title: 'Contacts', entity: 'Contact',
    searchAttributes: ['firstName', 'lastName', 'email'], searchHint: 'Search by first name, last name or email',
    legacyListPath: '/contact', legacyRecordPath: '/contact/'
  }
];

export const listByKey = (key: string): ListDefinition | undefined => LISTS.find(list => list.key === key);

/** The rebuilt list, if any, that a function on the menu opens. Keyed by function key in the registry. */
export const listForFunction = (functionKey: string): ListDefinition | undefined => listByKey(functionKey);
