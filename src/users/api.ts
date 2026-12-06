import { apiRequest } from '../api/http';

/** A person who can sign in to onCourse, as far as this screen shows them. No password is ever read or sent here. */
export interface StaffUser { id: number; name: string; email: string; roleId: number | null; administrator: boolean; active: boolean; lastSignedIn: string | null }
export interface Role { id: number; name: string }
export interface Centre { id: number; name: string }

interface UserAnswer { id?: number | null; firstName?: string | null; lastName?: string | null; email?: string | null; role?: number | null; admin?: boolean | null; active?: boolean | null; lastLoggedIn?: string | null }

export const getUsers = async (signal?: AbortSignal): Promise<StaffUser[]> => {
  const answer = await apiRequest<UserAnswer[]>('/user', { signal });
  return (Array.isArray(answer) ? answer : []).flatMap(user => typeof user.id === 'number' ? [{
    id: user.id, name: [user.firstName, user.lastName].filter(Boolean).join(' ') || 'No name', email: user.email ?? '',
    roleId: typeof user.role === 'number' ? user.role : null, administrator: user.admin === true, active: user.active === true, lastSignedIn: user.lastLoggedIn ?? null
  }] : []);
};

export const getRoles = async (signal?: AbortSignal): Promise<Role[]> => {
  const answer = await apiRequest<{ id?: number | null; name?: string | null }[]>('/role', { signal });
  return (Array.isArray(answer) ? answer : []).flatMap(role => typeof role.id === 'number' && role.name ? [{ id: role.id, name: role.name }] : []);
};

/** The sites a college banks cash and cheques to. Every user belongs to one; the server refuses a user without it. */
export const getCentres = async (signal?: AbortSignal): Promise<Centre[]> => {
  const answer = await apiRequest<{ rows?: { id: string; values: (string | null)[] }[] }>(`/list/plain?entity=Site&columns=name&search=${encodeURIComponent('isAdministrationCentre == true')}&pageSize=50`, { signal });
  return (answer.rows ?? []).map(row => ({ id: Number(row.id), name: row.values[0] ?? 'Site' }));
};

export interface NewUser { firstName: string; lastName: string; email: string; roleId: number | null; centreId: number | null }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What stops a new user being sent, by field. The limits are the server's own. */
export const newUserProblems = (form: NewUser, existing: readonly StaffUser[]): Partial<Record<keyof NewUser, string>> => {
  const problems: Partial<Record<keyof NewUser, string>> = {};
  const first = form.firstName.trim(), last = form.lastName.trim(), email = form.email.trim();
  if (!first) problems.firstName = 'Enter a first name.'; else if (first.length > 100) problems.firstName = 'A first name can be 100 characters at most.';
  if (!last) problems.lastName = 'Enter a last name.'; else if (last.length > 100) problems.lastName = 'A last name can be 100 characters at most.';
  if (!email) problems.email = 'Enter an email address.';
  else if (email.length > 128) problems.email = 'An email address can be 128 characters at most.';
  else if (!EMAIL.test(email)) problems.email = 'This does not look like an email address.';
  else if (existing.some(user => user.email.toLowerCase() === email.toLowerCase())) problems.email = 'Someone already signs in with this email address.';
  if (form.roleId === null) problems.roleId = 'Choose a role.';
  if (form.centreId === null) problems.centreId = 'Choose a site.';
  return problems;
};

/**
 * A new user as the server expects it. It is never an administrator and carries no password and no sign-in name:
 * onCourse emails an invitation, the person sets their own password, and they sign in with their email address.
 */
export const newUserBody = (form: NewUser) => ({
  active: true, firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(),
  administrationCentre: form.centreId, admin: false, role: form.roleId,
  accessEditor: false, tfaEnabled: false, passwordUpdateRequired: false, inviteAgain: false
});

/** Adds the user. This saves, and onCourse sends the invitation email. */
export const addUser = (form: NewUser): Promise<void> => apiRequest<void>('/user', { method: 'POST', body: newUserBody(form), noAnswer: true });
