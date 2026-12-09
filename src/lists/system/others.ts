import { CHIPS } from '../chips';
import { asDay, asMoney, asNumber, quote, type Item, type Spec } from './spec';

const facts = (list: readonly { label: string; value: string }[]) => list.filter(fact => fact.value);

/** A course's status: on the website, enabled only, or not offered (design system Status table). */
export const courseStatus = (offered: boolean, web: boolean): { kind: 'ok' | 'warn' | 'off'; text: string } =>
  offered && web ? { kind: 'ok', text: 'Visible online' } : offered ? { kind: 'warn', text: 'Enabled' } : { kind: 'off', text: 'Disabled' };

export const COURSES: Spec = {
  key: 'courses', entity: 'Course', title: 'Courses', one: 'Course',
  columns: ['name', 'code', 'currentlyOffered', 'isShownOnWeb', 'currentClassesCount', 'enrolmentType', 'isVET'],
  head: [{ key: 'classes', title: 'Current classes', numeric: true }, { key: 'enrolment', title: 'Enrolment' }],
  typed: text => `(name ~ ${quote(text)} or code ~ ${quote(text)})`,
  searchLabel: 'Search courses by name or code',
  sort: { by: 'name', ascending: true },
  chips: CHIPS.Course ?? [],
  toItem: (id, value): Item => {
    const status = courseStatus(value.currentlyOffered === 'true', value.isShownOnWeb === 'true');
    const classes = value.currentClassesCount ?? '';
    return {
      id, code: value.code ?? undefined, name: value.name ?? 'Course', badges: [status],
      cells: { classes, enrolment: value.enrolmentType ?? '' },
      facts: facts([{ label: 'Code', value: value.code ?? '' }, { label: 'Current classes', value: classes }, { label: 'Enrolment', value: value.enrolmentType ?? '' }, { label: 'Vocational', value: value.isVET === 'true' ? 'Yes' : value.isVET === 'false' ? 'No' : '' }])
    };
  }
};

/** What a contact is, in one word: a company, a tutor, a student, or a contact. */
export const contactKind = (company: boolean, tutor: boolean, student: boolean): string => company ? 'Company' : tutor ? 'Tutor' : student ? 'Student' : 'Contact';

export const CONTACTS: Spec = {
  key: 'contacts', entity: 'Contact', title: 'Contacts', one: 'Contact',
  columns: ['firstName', 'lastName', 'email', 'mobilePhone', 'isCompany', 'isTutor', 'isStudent', 'suburb'],
  head: [{ key: 'mobile', title: 'Mobile' }, { key: 'suburb', title: 'Suburb' }],
  typed: text => `(firstName ~ ${quote(text)} or lastName ~ ${quote(text)} or email ~ ${quote(text)})`,
  searchLabel: 'Search contacts by name or email',
  sort: { by: 'lastName', ascending: true },
  chips: CHIPS.Contact ?? [],
  toItem: (id, value): Item => {
    const company = value.isCompany === 'true';
    const name = company ? value.lastName ?? 'Company' : [value.firstName, value.lastName].filter(Boolean).join(' ') || 'Contact';
    // The second line is the email or mobile, never the date of birth (Table note).
    return {
      id, name, sub: value.email ?? value.mobilePhone ?? undefined,
      badges: [{ kind: 'info', text: contactKind(company, value.isTutor === 'true', value.isStudent === 'true') }],
      cells: { mobile: value.mobilePhone ?? '', suburb: value.suburb ?? '' },
      facts: facts([{ label: 'Email', value: value.email ?? '' }, { label: 'Mobile', value: value.mobilePhone ?? '' }, { label: 'Suburb', value: value.suburb ?? '' }])
    };
  }
};

/** An enrolment's status in the design system's words, from the server's status by name or by its display word. */
export const enrolmentStatus = (status: string | null | undefined): { kind: 'ok' | 'warn' | 'bad' | 'info' | 'off'; text: string } => {
  const said = (status ?? '').toUpperCase().replace(/\s+/g, '_');
  if (['SUCCESS', 'ACTIVE', 'COMPLETE'].includes(said)) return { kind: 'ok', text: 'Enrolled' };
  if (['IN_TRANSACTION', 'QUEUED', 'IN_TRANSACTION_', 'NEW'].includes(said)) return { kind: 'warn', text: 'Payment pending' };
  if (said.startsWith('FAILED') || said === 'CORRUPTED') return { kind: 'bad', text: 'Failed' };
  if (said === 'CANCELLED') return { kind: 'off', text: 'Cancelled' };
  if (said === 'REFUNDED') return { kind: 'off', text: 'Refunded' };
  return { kind: 'off', text: status || 'Unknown' };
};

export const ENROLMENTS: Spec = {
  key: 'enrolments', entity: 'Enrolment', title: 'Enrolments', one: 'Enrolment',
  columns: ['student.contact.fullName', 'courseClass.uniqueCode', 'courseClass.course.name', 'status', 'createdOn', 'source'],
  head: [{ key: 'enrolled', title: 'Enrolled on' }, { key: 'source', title: 'Source' }],
  typed: text => `(student.contact.firstName ~ ${quote(text)} or student.contact.lastName ~ ${quote(text)} or courseClass.course.name ~ ${quote(text)})`,
  searchLabel: 'Search enrolments by student or course',
  sort: { by: 'createdOn', ascending: false },
  chips: CHIPS.Enrolment ?? [],
  toItem: (id, value): Item => ({
    id, code: value['courseClass.uniqueCode'] ?? undefined, name: value['student.contact.fullName'] ?? 'Enrolment', sub: value['courseClass.course.name'] ?? undefined,
    badges: [enrolmentStatus(value.status)],
    cells: { enrolled: asDay(value.createdOn), source: value.source === 'W' || /web/i.test(value.source ?? '') ? 'Online' : value.source ? 'Office' : '' },
    facts: facts([{ label: 'Class', value: value['courseClass.uniqueCode'] ?? '' }, { label: 'Course', value: value['courseClass.course.name'] ?? '' }, { label: 'Enrolled on', value: asDay(value.createdOn) }])
  })
};

/** An invoice's status: paid, overdue or unpaid (design system Status table). */
export const invoiceStatus = (owing: number | null, overdue: number | null): { kind: 'ok' | 'warn' | 'bad'; text: string } =>
  owing === null || owing <= 0 ? { kind: 'ok', text: 'Paid' } : overdue !== null && overdue > 0 ? { kind: 'bad', text: 'Overdue' } : { kind: 'warn', text: 'Unpaid' };

export const INVOICES: Spec = {
  key: 'invoices', entity: 'AbstractInvoice', title: 'Invoices', one: 'Invoice',
  columns: ['invoiceNumber', 'contact.fullName', 'invoiceDate', 'dateDue', 'totalIncTax', 'amountOwing', 'overdue'],
  head: [{ key: 'date', title: 'Date' }, { key: 'due', title: 'Due' }, { key: 'total', title: 'Total', numeric: true }, { key: 'owing', title: 'Owing', numeric: true }],
  typed: text => /^\d+$/.test(text.trim()) ? `invoiceNumber == ${text.trim()}` : `(contact.firstName ~ ${quote(text)} or contact.lastName ~ ${quote(text)})`,
  searchLabel: 'Search invoices by number or name',
  sort: { by: 'invoiceDate', ascending: false },
  chips: CHIPS.AbstractInvoice ?? [],
  toItem: (id, value): Item => {
    const total = asNumber(value.totalIncTax), owing = asNumber(value.amountOwing);
    const whole = (amount: number | null) => amount === null ? '–' : asMoney(String(amount)).replace(/\.\d\d$/, '');
    return {
      id, code: value.invoiceNumber ? `#${value.invoiceNumber}` : undefined, name: value['contact.fullName'] ?? 'Invoice',
      badges: [invoiceStatus(owing, asNumber(value.overdue))],
      cells: { date: asDay(value.invoiceDate), due: asDay(value.dateDue), total: asMoney(value.totalIncTax), owing: asMoney(value.amountOwing) },
      // Money in tiles drops the cents (StatTile note).
      stats: [{ value: whole(total), label: 'Total' }, { value: whole(total !== null && owing !== null ? total - owing : null), label: 'Paid' }, { value: whole(owing), label: 'Owing' }],
      facts: facts([{ label: 'Invoice date', value: asDay(value.invoiceDate) }, { label: 'Due', value: asDay(value.dateDue) }, { label: 'Total', value: asMoney(value.totalIncTax) }, { label: 'Owing', value: asMoney(value.amountOwing) }])
    };
  }
};
