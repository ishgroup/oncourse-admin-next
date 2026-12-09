import { ApiError, apiRequest } from '../api/http';

/**
 * Where a save stands. A save ends one of three ways, and they are told apart:
 * - saved: onCourse answered that it saved;
 * - refused: onCourse answered that it did not, with its reason, so nothing was saved;
 * - unknown: no answer came, so it may or may not have saved, and it is not sent again blindly.
 * `moved` is a fourth way to stop before sending: someone changed the same field since it was shown.
 */
export type SaveStep =
  | { at: 'idle' }
  | { at: 'saving' }
  | { at: 'saved' }
  | { at: 'refused'; reason: string }
  | { at: 'moved'; fields: string[] }
  | { at: 'unknown' };

/** A record as the server sends it: whatever it holds, keyed by field. */
export type Whole = Record<string, unknown>;

/** Thrown, without sending, when a field being changed no longer holds what was shown. */
export class Moved extends Error {
  constructor(readonly fields: string[]) { super('Changed by someone else'); this.name = 'Moved'; }
}

/** Thrown when the record could not be read before saving: nothing was sent, so nothing was saved. */
export class NotSent extends Error {
  constructor() { super('Not sent'); this.name = 'NotSent'; }
}

/** What a failed save means. Only an answer from onCourse is certain; anything else is unknown. */
export const failureStep = (error: unknown, role: string): SaveStep => {
  if (error instanceof Moved) return { at: 'moved', fields: error.fields };
  if (error instanceof NotSent) return { at: 'refused', reason: 'onCourse could not be reached to read the record first, so nothing was sent.' };
  if (error instanceof ApiError) {
    if (error.failure === 'forbidden') return { at: 'refused', reason: `Your role does not include ${role}.` };
    if (error.failure === 'signed-out') return { at: 'refused', reason: 'You have been signed out. Sign in again and try once more.' };
    if (error.failure === 'rejected') return { at: 'refused', reason: error.detail ?? 'onCourse refused and gave no reason.' };
    if (error.status === 404) return { at: 'refused', reason: 'onCourse could not find this record. It may have been deleted.' };
  }
  return { at: 'unknown' };
};

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * The record to send: the record as read just now, with only the changed fields set. Every field this client does
 * not show goes back exactly as onCourse sent it. Throws `Moved` if a changed field no longer holds what was shown.
 */
export const wholeWith = (fresh: Whole, shown: Whole, changes: Whole): Whole => {
  const moved = Object.keys(changes).filter(key => !same(fresh[key], shown[key]));
  if (moved.length > 0) throw new Moved(moved);
  return { ...fresh, ...changes };
};

/** Only the fields whose value differs from what was shown. An empty result means there is nothing to save. */
export const changesFrom = (shown: Whole, edited: Whole): Whole =>
  Object.fromEntries(Object.entries(edited).filter(([key, value]) => !same(value, shown[key])));

/**
 * Saves changes to one record through a service that takes the whole record. The record is read afresh, checked
 * against what was shown, and sent back with only the changes. Answers with the record as it now stands.
 */
export const saveWhole = async (path: string, shown: Whole, changes: Whole, signal?: AbortSignal): Promise<Whole> => {
  const fresh = await apiRequest<Whole>(path, { signal }).catch((error: unknown) => {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new NotSent();
  });
  const body = wholeWith(fresh, shown, changes);
  await apiRequest<void>(path, { method: 'PUT', body, noAnswer: true, signal });
  return body;
};

/** The path a record of one service is read and saved at. */
export const wholePath = (service: string, id: number | string): string => `/list/entity/${service}/${encodeURIComponent(String(id))}`;
