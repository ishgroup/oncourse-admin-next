/** A class that ran, as the rollover lists it. */
export interface SourceClass { id: number; name: string; code: string; starts: string | null; enrolled: number | null; maximum: number | null; cancelled: boolean }
export interface Slot { classId: number; start: Date; end: Date; room: string | null; site: string | null; tutors: readonly string[] }
export interface Holiday { description?: string | null; startDate?: string | null; endDate?: string | null; startDateTime?: string | null; endDateTime?: string | null; repeat?: string | null; repeatEnd?: string | null; repeatEndAfter?: number | null; repeatOn?: string | null }
export interface Closure { name: string; start: Date; end: Date }

const DAY = 86400000;
const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
export const dateOnly = (text: string): Date => { const [year, month, day] = text.slice(0, 10).split('-').map(Number); return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1); };
export const isoDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** The Monday of the week a day falls in. */
export const weekOf = (date: Date): Date => { const day = midnight(date); return moved(day, -((day.getDay() + 6) % 7)); };

/**
 * How far everything moves, in days: enough to put the first chosen class into the week chosen for it.
 * Always whole weeks, so every class keeps its weekday, and the classes keep their spacing from one another.
 * Any day of the chosen week gives the same answer.
 */
export const shiftToWeek = (firstClass: Date, chosenWeek: Date): number =>
  Math.round((weekOf(chosenWeek).getTime() - weekOf(firstClass).getTime()) / DAY / 7) * 7;

/** The chosen class that starts first, which the chosen week is measured from. Classes with no start are skipped. */
export const firstToStart = <T extends Pick<SourceClass, 'starts'>>(classes: readonly T[]): T | undefined =>
  classes.filter(item => item.starts).sort((a, b) => (a.starts ?? '').localeCompare(b.starts ?? ''))[0];

/** Moves a moment by whole days and keeps its clock time, whatever daylight saving does in between. */
export const moved = (when: Date, days: number): Date => new Date(when.getFullYear(), when.getMonth(), when.getDate() + days, when.getHours(), when.getMinutes());

const step = (date: Date, unit: string, count: number): Date => {
  if (unit === 'hour') return new Date(date.getTime() + count * 3600000);
  if (unit === 'day') return moved(date, count);
  if (unit === 'week') return moved(date, count * 7);
  if (unit === 'month') return new Date(date.getFullYear(), date.getMonth() + count, date.getDate(), date.getHours(), date.getMinutes());
  return new Date(date.getFullYear() + count, date.getMonth(), date.getDate(), date.getHours(), date.getMinutes());
};

/** Every time the college is closed between two days, with repeating holidays written out one by one. */
export const closures = (holidays: readonly Holiday[], from: Date, to: Date): Closure[] => {
  const found: Closure[] = [];
  for (const holiday of holidays) {
    const allDay = Boolean(holiday.startDate);
    const first = holiday.startDate ? dateOnly(holiday.startDate) : holiday.startDateTime ? new Date(holiday.startDateTime) : undefined;
    const last = holiday.endDate ? moved(dateOnly(holiday.endDate), 1) : holiday.endDateTime ? new Date(holiday.endDateTime) : first && allDay ? moved(first, 1) : first;
    if (!first || !last || Number.isNaN(first.getTime()) || Number.isNaN(last.getTime())) continue;
    const unit = holiday.repeat && holiday.repeat !== 'none' ? holiday.repeat : undefined;
    const limit = unit && holiday.repeatEnd === 'after' ? Math.max(1, Math.trunc(holiday.repeatEndAfter ?? 1)) : unit ? 3000 : 1;
    const until = unit && holiday.repeatEnd === 'onDate' && holiday.repeatOn ? moved(dateOnly(holiday.repeatOn), 1) : undefined;
    for (let turn = 0; turn < limit; turn++) {
      const start = unit ? step(first, unit, turn) : first;
      if (start >= to || (until && start >= until)) break;
      const end = unit ? step(last, unit, turn) : last;
      if (end > from) found.push({ name: holiday.description?.trim() || 'Holiday', start, end });
    }
  }
  return found.sort((a, b) => a.start.getTime() - b.start.getTime());
};

const overlap = (a: { start: Date; end: Date }, b: { start: Date; end: Date }) => a.start < b.end && b.start < a.end;
const place = (slot: Slot) => slot.room ? `${slot.room}|${slot.site ?? ''}` : undefined;

export interface Finding { kind: 'holiday' | 'room' | 'tutor'; when: Date; what: string }

/**
 * What would need fixing if a class's sessions were created at their new times: a session while the college
 * is closed, a room already in use, or a tutor already teaching. `others` is every other session at those
 * times, whether it exists already or would be created in the same run.
 */
export const findings = (mine: readonly Slot[], closed: readonly Closure[], others: readonly (Slot & { label: string })[]): Finding[] => {
  const found: Finding[] = [];
  for (const slot of mine) {
    const holiday = closed.find(item => overlap(slot, item));
    if (holiday) found.push({ kind: 'holiday', when: slot.start, what: holiday.name });
    for (const other of others) {
      if (other.classId === slot.classId || !overlap(slot, other)) continue;
      if (place(slot) && place(slot) === place(other)) found.push({ kind: 'room', when: slot.start, what: `${slot.room} is used by ${other.label}` });
      const shared = slot.tutors.filter(tutor => other.tutors.includes(tutor));
      if (shared.length > 0) found.push({ kind: 'tutor', when: slot.start, what: `${shared.join(', ')} ${shared.length === 1 ? 'is' : 'are'} teaching ${other.label}` });
    }
  }
  return found;
};

const quoted = (text: string) => `"${text.trim().replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

/** The search for classes that started in a period, optionally narrowed by course. What is typed is quoted. */
export const sourceSearch = (from: string, to: string, typed: string): string => {
  const until = isoDay(moved(dateOnly(to), 1));
  const narrowed = typed.trim() ? ` and (course.name ~ ${quoted(typed)} or course.code ~ ${quoted(typed)})` : '';
  return `startDateTime >= ${from} and startDateTime < ${until}${narrowed}`;
};
