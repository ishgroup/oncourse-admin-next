/**
 * The front desk as four steps, in the design system's shape (Patterns.md, Front desk): Student, Classes,
 * Payment, Done. These rules decide where the person can go; the screen only shows it.
 */
export type DeskStage = 'student' | 'classes' | 'payment';
export const DESK_STAGES: readonly { key: DeskStage; title: string }[] = [
  { key: 'student', title: 'Student' },
  { key: 'classes', title: 'Classes' },
  { key: 'payment', title: 'Payment' }
];

/** Whether a step can be opened: each needs what the one before it chose. Going back is always allowed. */
export const canOpenStage = (stage: DeskStage, chosen: { people: number; classes: number }): boolean => {
  if (stage === 'student') return true;
  if (stage === 'classes') return chosen.people > 0;
  return chosen.people > 0 && chosen.classes > 0;
};

/** The step after this one, or undefined at the last. */
export const nextStage = (stage: DeskStage): DeskStage | undefined => DESK_STAGES[DESK_STAGES.findIndex(item => item.key === stage) + 1]?.key;

/** Whether a way of paying is cash, by the name the college gave it. Only then does the desk work out change. */
export const isCash = (name: string | undefined): boolean => /\bcash\b/i.test(name ?? '');

/**
 * Change from cash handed over, in cents to avoid rounding. Nothing is worked out from an amount that is not a
 * number; an amount short of the total says how much more is needed.
 */
export const cashChange = (total: number, handed: string): { change: number } | { short: number } | undefined => {
  const typed = handed.replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(typed)) return undefined;
  const cents = Math.round(Number(typed) * 100) - Math.round(total * 100);
  return cents >= 0 ? { change: cents / 100 } : { short: -cents / 100 };
};

/** Where the desk opens: the first step that still needs something, so a person and class sent from a record go straight to payment. */
export const firstStage = (chosen: { people: number; classes: number }): DeskStage =>
  chosen.people === 0 ? 'student' : chosen.classes === 0 ? 'classes' : 'payment';

/** A class with no places left. A class that does not count places is never full. */
export const isFull = (placesLeft: number | null): boolean => placesLeft !== null && placesLeft <= 0;

/**
 * What the desk can do about a full class. It never enrols into one. Where the course keeps a waiting list and
 * someone is chosen, it offers one entry: in the first person's name, for as many places as people chosen.
 */
export const waitingOffer = (item: { courseId: number | null; waitingList: boolean }, people: readonly { id: number; name: string }[]): { offer: true; contactId: number; name: string; places: number; courseId: number } | { offer: false; why: string } => {
  if (!item.waitingList || item.courseId === null) return { offer: false, why: 'This course does not keep a waiting list.' };
  const first = people[0];
  if (!first) return { offer: false, why: 'Choose the person first, then come back to this class.' };
  return { offer: true, contactId: first.id, name: first.name, places: people.length, courseId: item.courseId };
};

/**
 * The ways to pay, most used first. Ties, and anything never used, keep the order the college set them up in.
 * With no record of use the order is the college's own.
 */
export const byUse = <T extends { id: number }>(methods: readonly T[], use: Readonly<Record<number, number>>): T[] =>
  methods.map((method, index) => ({ method, index })).sort((a, b) => (use[b.method.id] ?? 0) - (use[a.method.id] ?? 0) || a.index - b.index).map(item => item.method);
