import { CHIPS } from '../chips';
import { asDay, asMoney, asNumber, quote, type Item, type Spec } from './spec';

/** Where a class is in its life, in the design system's words. */
export const classStatus = (cancelled: boolean, start: string | null, end: string | null, now: Date): { kind: 'ok' | 'info' | 'off'; text: string } => {
  if (cancelled) return { kind: 'off', text: 'Cancelled' };
  const begins = start ? new Date(start) : null, ends = end ? new Date(end) : null;
  if (ends && ends < now) return { kind: 'off', text: 'Completed' };
  if (begins && begins > now) return { kind: 'info', text: 'Upcoming' };
  if (begins) return { kind: 'ok', text: 'In progress' };
  return { kind: 'info', text: 'Not scheduled' };
};

/** The server's class list writes "not set" where a class has no tutor (seen on the demo, 9 December 2026). */
export const tutorsOf = (value: string | null | undefined): string => !value || value.trim().toLowerCase() === 'not set' ? '' : value.trim();

/** The one problem worth a second badge: no tutor is worse than being below the minimum (Badge note). */
export const classProblem = (live: boolean, tutors: string, enrolled: number | null, minimum: number | null): { kind: 'bad' | 'warn'; text: string } | undefined => {
  if (!live) return undefined;
  if (!tutors.trim()) return { kind: 'bad', text: 'No tutor' };
  if (enrolled !== null && minimum !== null && minimum > 0 && enrolled < minimum) return { kind: 'warn', text: 'Below minimum' };
  return undefined;
};

export const CLASSES: Spec = {
  key: 'classes',
  entity: 'CourseClass',
  title: 'Classes',
  one: 'Class',
  columns: ['course.name', 'uniqueCode', 'startDateTime', 'endDateTime', 'room.site.name', 'tutorsAbridged', 'validEnrolmentCount', 'maximumPlaces', 'minimumPlaces', 'feeIncGst', 'isCancelled', 'isShownOnWeb'],
  head: [{ key: 'starts', title: 'Starts' }, { key: 'site', title: 'Site' }, { key: 'enrolled', title: 'Enrolled' }],
  typed: text => `(course.name ~ ${quote(text)} or course.code ~ ${quote(text)} or code ~ ${quote(text)})`,
  searchLabel: 'Search classes by course, course code or class code',
  sort: { by: 'startDateTime', ascending: false },
  chips: CHIPS.CourseClass ?? [],
  toItem: (id, value, now): Item => {
    const cancelled = value.isCancelled === 'true';
    const status = classStatus(cancelled, value.startDateTime ?? null, value.endDateTime ?? null, now);
    const enrolled = asNumber(value.validEnrolmentCount), maximum = asNumber(value.maximumPlaces), minimum = asNumber(value.minimumPlaces);
    const tutors = tutorsOf(value.tutorsAbridged);
    const problem = classProblem(status.text === 'In progress' || status.text === 'Upcoming', tutors, enrolled, minimum);
    const fee = asMoney(value.feeIncGst);
    const site = value['room.site.name'] ?? '';
    return {
      id,
      code: value.uniqueCode ?? undefined,
      name: value['course.name'] ?? 'Class',
      badges: problem ? [status, problem] : [status],
      cells: { starts: asDay(value.startDateTime), site },
      progress: maximum !== null && maximum > 0 && enrolled !== null ? { value: enrolled, max: maximum } : undefined,
      stats: [
        { value: maximum !== null && enrolled !== null ? `${enrolled}/${maximum}` : String(enrolled ?? '–'), label: 'Enrolled' },
        { value: minimum !== null ? String(minimum) : '–', label: 'Minimum to run' },
        { value: fee ? fee.replace(/\.00$/, '') : '–', label: 'Fee' }
      ],
      facts: [
        { label: 'Starts', value: asDay(value.startDateTime) },
        { label: 'Ends', value: asDay(value.endDateTime) },
        { label: 'Site', value: site },
        { label: 'Tutor', value: tutors },
        { label: 'Fee', value: fee },
        { label: 'On the website', value: value.isShownOnWeb === 'true' ? 'Shown' : value.isShownOnWeb === 'false' ? 'Not shown' : '' }
      ].filter(fact => fact.value)
    };
  }
};
