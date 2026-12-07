import { apiRequest } from '../api/http';

export interface NewPerson { firstName: string; lastName: string; email: string; mobile: string; birthDate: string; street: string; suburb: string; state: string; postcode: string; student: boolean }
export const BLANK_PERSON: NewPerson = { firstName: '', lastName: '', email: '', mobile: '', birthDate: '', street: '', suburb: '', state: '', postcode: '', student: true };
export interface Likely { id: number; name: string; email: string | null; mobile: string | null; suburb: string | null }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const quoted = (text: string) => `"${text.trim().replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const orNull = (text: string) => text.trim() || null;

/** What stops a new person being added, by field. Only a name is required; the rest is checked if given. */
export const newPersonProblems = (form: NewPerson, today: Date): Partial<Record<keyof NewPerson, string>> => {
  const problems: Partial<Record<keyof NewPerson, string>> = {};
  if (!form.firstName.trim()) problems.firstName = 'Enter a first name.';
  if (!form.lastName.trim()) problems.lastName = 'Enter a last name.';
  if (form.email.trim() && !EMAIL.test(form.email.trim())) problems.email = 'This does not look like an email address.';
  if (form.mobile.trim() && !/^\+?[\d\s()-]{6,}$/.test(form.mobile.trim())) problems.mobile = 'A phone number can hold digits, spaces and a leading plus.';
  if (form.birthDate) {
    const born = new Date(`${form.birthDate}T00:00:00`);
    if (Number.isNaN(born.getTime())) problems.birthDate = 'Enter a date.';
    else if (born > today) problems.birthDate = 'A date of birth cannot be in the future.';
  }
  return problems;
};

/** People already in onCourse who may be this person: the same email, or the same first and last name. */
export const likelySearch = (form: NewPerson): string => {
  const sameName = `(firstName ~ ${quoted(form.firstName)} and lastName ~ ${quoted(form.lastName)})`;
  return `(${form.email.trim() ? `email ~ ${quoted(form.email)} or ` : ''}${sameName}) and isCompany is false`;
};

export const findLikely = async (form: NewPerson, signal?: AbortSignal): Promise<Likely[]> => {
  const answer = await apiRequest<{ rows?: { id: string; values: (string | null)[] }[] }>(`/list/plain?entity=Contact&columns=firstName,lastName,email,mobilePhone,suburb&search=${encodeURIComponent(likelySearch(form))}&pageSize=8`, { signal });
  return (answer.rows ?? []).map(row => ({ id: Number(row.id), name: [row.values[0], row.values[1]].filter(Boolean).join(' ') || 'No name', email: row.values[2] ?? null, mobile: row.values[3] ?? null, suburb: row.values[4] ?? null }));
};

/**
 * A new person as the server expects one. The starting values are the existing client's own for a new contact
 * and, for a student, a new student: nothing about them is stated beyond what was typed.
 */
export const newPersonBody = (form: NewPerson) => ({
  id: 0, tutor: null, middleName: null, gender: null,
  firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: orNull(form.email), mobilePhone: orNull(form.mobile), birthDate: form.birthDate || null,
  street: orNull(form.street), suburb: orNull(form.suburb), state: orNull(form.state), postcode: orNull(form.postcode),
  allowSms: false, allowPost: false, allowEmail: true, isCompany: false,
  deliveryStatusPost: 0, deliveryStatusSms: 0, deliveryStatusEmail: 0, customFields: {}, abandonedCarts: [], tags: [],
  student: form.student ? {
    labourForceStatus: 'Not stated', englishProficiency: 'Not stated', highestSchoolLevel: 'Not stated', citizenship: 'No information', feeHelpEligible: false,
    indigenousStatus: 'Not stated', priorEducationCode: 'Not stated', isOverseasClient: false, disabilityType: 'Not stated',
    clientIndustryEmployment: 'Not Stated', clientOccupationIdentifier: 'Not Stated'
  } : null
});

/** Adds the person. This saves. Answers with the new record's number. */
export const addPerson = async (form: NewPerson): Promise<number> => {
  const answer = await apiRequest<number[] | number>('/list/entity/contact', { method: 'POST', body: newPersonBody(form) });
  const id = Array.isArray(answer) ? answer[0] : answer;
  if (typeof id !== 'number' || !Number.isFinite(id) || id <= 0) throw new Error('The server did not say which record it made.');
  return id;
};
