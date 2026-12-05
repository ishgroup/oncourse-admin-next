/**
 * Reference screens: the short tables a college sets up once and everything else refers to. Each is one read of
 * a service the existing client already uses. They are shown read only; the existing screen is one link away.
 */
type Row = Record<string, unknown>;

export interface ReferenceColumn {
  title: string;
  /** What to show for one row. A boolean is written as Yes or No; an empty value as nothing. */
  value: (row: Row) => unknown;
  figure?: boolean;
  /** When the value is the id of an account, the cell links to it. */
  account?: boolean;
}

export interface ReferenceDefinition {
  /** The same key as the function in the registry. Its address here is /reference/<key>. */
  key: string;
  /** Under /a/v1. */
  path: string;
  /** What the table holds, for the sentence above it. */
  about: string;
  empty: string;
  columns: ReferenceColumn[];
}

const text = (title: string, field: string): ReferenceColumn => ({ title, value: row => row[field] });
const day = (value: unknown): string => typeof value === 'string' ? value.slice(0, 10) : '';
const count = (value: unknown): number => Array.isArray(value) ? value.length : 0;
const questions = (row: Row): number =>
  count(row.fields) + (Array.isArray(row.headings) ? row.headings.reduce((sum: number, heading: unknown) => sum + count((heading as Row | null)?.fields), 0) : 0);
export const percent = (rate: unknown): string => typeof rate === 'number' ? `${Math.round(rate * 10000) / 100}%` : '';

export const REFERENCES: readonly ReferenceDefinition[] = [
  { key: 'holidays', path: '/holiday', about: 'Days when the college does not run classes. The timetable warns when a session falls on one.', empty: 'No holidays have been set.',
    columns: [text('Holiday', 'description'), { title: 'From', value: row => day(row.startDate ?? row.startDateTime) }, { title: 'Until', value: row => day(row.endDate ?? row.endDateTime) }, { title: 'Repeats', value: row => row.repeat && row.repeat !== 'none' ? row.repeat : 'No' }] },
  { key: 'paymentTypes', path: '/preference/payment/type', about: 'The ways the college takes and makes payments, and the account each one is banked to.', empty: 'No payment types have been set.',
    columns: [text('Name', 'name'), text('Kind', 'type'), text('In use', 'active'), text('Banked automatically', 'bankedAuto'), text('Checked against the bank', 'reconcilable'), { title: 'Account', value: row => row.accountId, account: true }] },
  { key: 'taxTypes', path: '/preference/tax', about: 'The tax rates that can be applied to fees and products.', empty: 'No tax types have been set.',
    columns: [text('Code', 'code'), text('Description', 'description'), { title: 'Rate', value: row => percent(row.rate), figure: true }, text('Counts as GST', 'gst'), { title: 'Payable account', value: row => row.payableAccountId, account: true }, { title: 'Receivable account', value: row => row.receivableAccountId, account: true }] },
  { key: 'concessionTypes', path: '/preference/concession/type', about: 'The concessions a student can hold. Discounts can be limited to them.', empty: 'No concession types have been set.',
    columns: [text('Name', 'name'), text('Needs a card number', 'requireNumber'), text('Needs an expiry date', 'requireExpary'), text('Offered on the website', 'allowOnWeb')] },
  { key: 'fundingContract', path: '/preference/fundingcontract', about: 'The funding arrangements an enrolment can be reported under, and the reporting format each one uses.', empty: 'No funding contracts have been set.',
    columns: [text('Name', 'name'), text('Reporting format', 'flavour'), text('In use', 'active')] },
  { key: 'contactRelationTypes', path: '/preference/contact/relation/type', about: 'How two contacts can be related, read from each side.', empty: 'No relation types have been set.',
    columns: [text('Relationship', 'relationName'), text('From the other side', 'reverseRelationName'), text('Gives portal access', 'portalAccess'), text('Built in', 'systemType')] },
  { key: 'sellableItemsRelationTypes', path: '/preference/entity/relation/type', about: 'How courses and products can be linked to each other, such as one course leading to the next.', empty: 'No relation types have been set.',
    columns: [text('Name', 'name'), text('From', 'fromName'), text('To', 'toName'), text('In the cart', 'shoppingCart'), text('Shown on the website', 'isShownOnWeb'), text('Description', 'description')] },
  { key: 'customFields', path: '/preference/field/type', about: 'Extra fields the college has added to its records.', empty: 'No custom fields have been added.',
    columns: [text('Name', 'name'), text('On', 'entityType'), text('Kind', 'dataType'), text('Key', 'fieldKey'), text('Required', 'mandatory')] },
  { key: 'dataCollectionForms', path: '/datacollection/form', about: 'The forms students fill in when they enrol, apply, join a waiting list or give feedback.', empty: 'No forms have been set.',
    columns: [text('Name', 'name'), text('Used for', 'type'), { title: 'Questions', value: questions, figure: true }] },
  { key: 'dataCollectionRules', path: '/datacollection/rule', about: 'Which form is used for each kind of course. A course is given one rule.', empty: 'No rules have been set.',
    columns: [text('Rule', 'name'), text('Enrolment form', 'enrolmentFormName'), text('Application form', 'applicationFormName'), text('Waiting list form', 'waitingListFormName')] }
];

export const referenceByKey = (key: string): ReferenceDefinition | undefined => REFERENCES.find(item => item.key === key);
