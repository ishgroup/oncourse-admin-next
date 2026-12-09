import type { EditField } from '../save/EditFields';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phone = (value: string) => value.trim() && !/^\+?[\d\s()-]{6,}$/.test(value.trim()) ? 'A phone number can hold digits, spaces and a leading plus.' : undefined;
const born = (value: string) => {
  if (!value) return undefined;
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return 'Enter a date.';
  return date > new Date() ? 'A date of birth cannot be in the future.' : undefined;
};

/**
 * What may be changed about a contact here: who they are and how to reach them. The server checks the same things
 * again (names, lengths, email format, a birth date not in the future) and its refusal is shown as it is given.
 * Student, tutor, tax and concession details are not offered.
 */
export const contactFields = (isCompany: boolean): EditField[] => [
  ...(isCompany ? [] : [{ key: 'firstName', label: 'First name' }, { key: 'middleName', label: 'Middle name', optional: true }] satisfies EditField[]),
  { key: 'lastName', label: isCompany ? 'Company name' : 'Last name' },
  { key: 'email', label: 'Email', kind: 'email', optional: true, problem: value => value.trim() && !EMAIL.test(value.trim()) ? 'This does not look like an email address.' : undefined },
  { key: 'mobilePhone', label: 'Mobile', kind: 'tel', optional: true, problem: phone },
  { key: 'homePhone', label: 'Home phone', kind: 'tel', optional: true, problem: phone },
  { key: 'workPhone', label: 'Work phone', kind: 'tel', optional: true, problem: phone },
  ...(isCompany ? [] : [{ key: 'birthDate', label: 'Date of birth', kind: 'date', optional: true, problem: born }] satisfies EditField[]),
  { key: 'street', label: 'Street', optional: true },
  { key: 'suburb', label: 'Suburb', optional: true },
  { key: 'state', label: 'State', optional: true },
  { key: 'postcode', label: 'Postcode', optional: true }
];

export const CONTACT_CHOICES: EditField[] = [
  { key: 'allowEmail', label: 'Email', kind: 'yesno' },
  { key: 'allowSms', label: 'SMS', kind: 'yesno' },
  { key: 'allowPost', label: 'Post', kind: 'yesno' }
];
