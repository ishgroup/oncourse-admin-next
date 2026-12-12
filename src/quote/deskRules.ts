import { buildSearch } from '../lists/rules';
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

/** A gift voucher as the desk needs it. `remaining` is the money still on it. */
export interface DeskVoucher {
  id: number;
  name: string;
  code: string;
  remaining: number;
  expires: string | null;
  status: string;
  /** Set when the voucher may only be used by one person. */
  forContactId: number | null;
  /** A voucher that pays for a number of enrolments in particular courses, not an amount of money. */
  perCourse: boolean;
}

/** A voucher code as typed: letters, digits and dashes only, so it can never be read as part of a search. */
export const tidyVoucherCode = (typed: string): string | undefined => {
  const code = typed.trim().replace(/\s+/g, '');
  return /^[A-Za-z0-9-]{3,40}$/.test(code) ? code : undefined;
};

/**
 * Why a voucher cannot be used here, or undefined when it can. The first four are the existing checkout's own
 * checks and wording. The desk redeems vouchers that hold money; one that pays for enrolments in particular
 * courses is worked out differently and stays on the existing screen.
 */
export const voucherProblem = (voucher: DeskVoucher | undefined, payerId: number | undefined, already: readonly number[]): string | undefined => {
  if (!voucher || !['Redeemed', 'Expired', 'Active'].includes(voucher.status)) return 'The code you have entered was incorrect or not available.';
  if (voucher.status === 'Redeemed') return 'The voucher code you have entered has already been redeemed.';
  if (voucher.status === 'Expired') return 'The voucher code you have entered has expired and cannot be used.';
  if (already.includes(voucher.id)) return 'This code was already added.';
  if (voucher.perCourse) return 'This voucher pays for enrolments in particular courses, not an amount of money. Redeem it in Checkout in existing onCourse.';
  if (voucher.remaining <= 0) return 'This voucher has no money left on it.';
  if (voucher.forContactId !== null && voucher.forContactId !== payerId) return 'This voucher can only be used by the person it belongs to. It can pay when they are the first person chosen.';
  return undefined;
};

const cents = (amount: number): number => Math.round(amount * 100);

/**
 * What each voucher pays towards the total, in the order they were added: each pays as much as it holds until
 * nothing is left to pay. This is the existing checkout's rule for vouchers that hold money. Worked in cents.
 */
export const applyVouchers = (total: number, vouchers: readonly { id: number; remaining: number }[]): { applied: Record<number, number>; covered: number; left: number } => {
  let left = Math.max(0, cents(total));
  const applied: Record<number, number> = {};
  for (const voucher of vouchers) {
    const pays = Math.min(left, Math.max(0, cents(voucher.remaining)));
    if (pays > 0) applied[voucher.id] = pays / 100;
    left -= pays;
  }
  const covered = Math.max(0, cents(total)) - left;
  return { applied, covered: covered / 100, left: left / 100 };
};

/**
 * The three amounts the checkout service is sent, as the existing client sends them:
 * - payNow: the money recorded by the chosen way of paying, after vouchers;
 * - payForThisInvoice: what is paid towards this invoice in all, vouchers included (the server takes the voucher
 *   part off again to find the money part, and refuses if the two do not agree);
 * - paymentMethodId: none when nothing is left to pay in money, or when paying later.
 */
export const payAmounts = (total: number, covered: number, paymentId: number | null): { paymentMethodId: number | null; payNow: number; payForThisInvoice: number } => {
  const left = (cents(total) - cents(covered)) / 100;
  if (paymentId === null || left <= 0) return { paymentMethodId: null, payNow: 0, payForThisInvoice: covered };
  return { paymentMethodId: paymentId, payNow: left, payForThisInvoice: total };
};

/** A person as the desk's search shows them. `owing` is undefined when it is not known (the role may not see invoices). */
export interface DeskPerson { id: number; name: string; email: string | null; mobile: string | null; owing?: number }

/** Up to two initials for the round badge beside a name. */
export const initialsOf = (name: string): string =>
  name.trim().split(/\s+/).filter(Boolean).map(part => part[0]?.toUpperCase() ?? '').filter(letter => /[A-Z]/.test(letter)).slice(0, 2).join('') || '?';

/**
 * What was typed in the person search, ready to look up. A phone number is searched without its spaces, dashes or
 * brackets, because onCourse stores mobiles as digits only. Anything else is searched as typed.
 */
export const personSearchText = (typed: string): string => {
  const trimmed = typed.trim();
  return /^\+?[\d\s()-]+$/.test(trimmed) ? trimmed.replace(/[\s()-]/g, '') : trimmed;
};

const quoted = (text: string): string => `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

/**
 * The search for a person at the desk: first name, last name, email or mobile, and a full name typed as two words
 * ("Sam Lee") as first name and last name together. Undefined when nothing was typed. What was typed is quoted.
 */
export const personSearch = (typed: string): string | undefined => {
  const text = personSearchText(typed);
  const any = buildSearch(text, ['firstName', 'lastName', 'email', 'mobilePhone']);
  if (!any) return undefined;
  const words = text.split(/\s+/);
  return words.length >= 2 ? `${any} or (firstName ~ ${quoted(words[0] ?? '')} and lastName ~ ${quoted(words.slice(1).join(' '))})` : any;
};

/** Pressing Enter picks a person only when there is exactly one match. With two people of one name it must be a click. */
export const enterPicks = <T,>(matches: readonly T[]): T | undefined => matches.length === 1 ? matches[0] : undefined;

/** Someone new needs a first and last name, and a mobile or an email, so the college can reach them. */
export const reachProblem = (mobile: string, email: string): string | undefined =>
  mobile.trim() === '' && email.trim() === '' ? 'Enter a mobile or an email, so the college can reach them.' : undefined;

/**
 * What a class costs in the summary. Once onCourse has priced the enrolment it is what onCourse says, for everyone
 * enrolling in it, discounts included. Before that it is the class's listed fee for each person. Undefined when the
 * class has no listed fee and there is no price yet: the summary then shows no figure rather than a guess.
 */
export const classPrice = (item: { id: number; fee: number | null }, people: number, lines: readonly { classId: number; total: number }[] | undefined): number | undefined => {
  const own = lines?.filter(line => line.classId === item.id) ?? [];
  if (own.length > 0) return own.reduce((sum, line) => sum + Math.round(line.total * 100), 0) / 100;
  return item.fee === null ? undefined : Math.round(item.fee * 100) * Math.max(people, 1) / 100;
};

/** How the payment step will finish, for the label on the main button. */
export type DeskOutcome =
  | { kind: 'undecided' }
  | { kind: 'free' }
  | { kind: 'voucher' }
  | { kind: 'later'; amount: string }
  | { kind: 'paid'; amount: string; by: string };

/**
 * The main button says what pressing it does, as the design system's Front desk pattern asks: "Continue to
 * payment", "Cash received · $165.00", "Enrol and invoice $165.00".
 */
export const mainLabel = (stage: DeskStage, outcome: DeskOutcome): string => {
  if (stage === 'student') return 'Continue to classes';
  if (stage === 'classes') return 'Continue to payment';
  switch (outcome.kind) {
    case 'undecided': return 'Enrol';
    case 'free': return 'Enrol, nothing to pay';
    case 'voucher': return 'Enrol, paid by gift voucher';
    case 'later': return `Enrol and invoice ${outcome.amount}`;
    case 'paid': return isCash(outcome.by) ? `Cash received · ${outcome.amount}` : `${outcome.by} · ${outcome.amount}`;
  }
};
