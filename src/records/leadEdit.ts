import type { EditField } from '../save/EditFields';

/**
 * What may be changed about a lead: whether it is still open, how many students it is for, and when to follow up.
 *
 * Read in the server's LeadApiService before this was offered:
 * - a lead needs a status and at least one student;
 * - a lead with nobody assigned is assigned to whoever saves it, so the form says so first (leadWarning);
 * - the courses and products of interest, sites, tags and documents are rewritten from what is sent, so they go
 *   back exactly as read;
 * - the note of what was asked for is read-only on the server: it is sent back but never stored, so it is not offered.
 * The estimated value is a money figure and is not offered here.
 */
export const LEAD_FIELDS: EditField[] = [
  { key: 'status', label: 'Status', kind: 'select', options: [{ value: 'Open', label: 'Open' }, { value: 'Closed', label: 'Closed' }] },
  { key: 'studentCount', label: 'Students', kind: 'number', problem: value => /^[1-9]\d*$/.test(value.trim()) ? undefined : 'Enter a whole number, 1 or more.' },
  { key: 'nextActionOn', label: 'Next action', kind: 'datetime', optional: true, hint: 'When to follow this lead up.' }
];

/** Said before the save when it will do more than was typed: a lead with nobody assigned becomes the saver's. */
export const leadWarning = (lead: { assignToId: number | null }): string | undefined =>
  lead.assignToId === null || lead.assignToId === undefined ? 'Nobody is assigned to this lead. Saving it assigns it to you.' : undefined;
