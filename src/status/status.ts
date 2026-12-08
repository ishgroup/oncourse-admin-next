/**
 * Status badges, from the onCourse design system's Status pattern (design-system/Patterns.md, owned by product).
 * One kind per badge, worded for the person reading it:
 *   ok   healthy and live          warn  needs a look soon     bad  needs action now
 *   info neutral future state      off   finished or inactive
 */
export type StatusKind = 'ok' | 'warn' | 'bad' | 'info' | 'off';

/** The design system's Status table, word for word. A word not in it is decided by the rule that shows it. */
export const STATUS_TABLE: Readonly<Record<StatusKind, readonly string[]>> = {
  ok: ['Visible online', 'In progress', 'Paid', 'Passing', 'Enrolled'],
  warn: ['Enabled', 'Unpaid', 'Below minimum', 'Payment pending'],
  bad: ['Overdue', 'Failing', 'No tutor', 'Full'],
  info: ['Upcoming', 'Scheduled'],
  off: ['Completed', 'Cancelled', 'Draft', 'Disabled', 'Refunded']
};

/**
 * Where this client words a status differently from the table, or decides it differently, and why. Each is a
 * question for product, not a silent change.
 */
export const STATUS_DIFFERENCES: Readonly<Record<string, { kind: StatusKind; why: string }>> = {
  Full: { kind: 'ok', why: 'On a class record a full class is a success for the college, and the coloured squares show it in dark green. The table marks Full as bad because, at the desk, a full class cannot take the person in front of you; Front desk follows the table.' }
};

/** The kind the design system gives a status word, or undefined when the table does not name it. */
export const statusKind = (word: string): StatusKind | undefined => {
  const text = word.trim().toLowerCase();
  if (/^\d+ left$/.test(text)) return 'warn';
  for (const kind of Object.keys(STATUS_TABLE) as StatusKind[]) {
    if (STATUS_TABLE[kind].some(entry => entry.toLowerCase() === text)) return kind;
  }
  return undefined;
};

/** Places left in a class as the desk sees it: "Full" is bad, three or fewer is a warning (Front desk pattern). */
export const placesLeft = (left: number | null): { label: string; kind: StatusKind } | undefined => {
  if (left === null) return undefined;
  if (left <= 0) return { label: 'Full', kind: 'bad' };
  return { label: `${left} left`, kind: left <= 3 ? 'warn' : 'ok' };
};
