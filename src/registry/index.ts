import { FUNCTIONS } from './functions.data';
import type { Area, FunctionEntry, GroupKey } from './types';

export type { Area, AreaKey, FunctionEntry, GroupKey } from './types';
export { FUNCTIONS };

export const AREAS: readonly Area[] = [
  { key: 'programs', title: 'Programs', summary: 'Courses, classes, faculties and qualifications', slice: 2 },
  { key: 'enrolments', title: 'Enrolments', summary: 'Enrol, applications and waiting lists', slice: 1 },
  { key: 'people', title: 'People', summary: 'Students, tutors, companies and messages', slice: 3 },
  { key: 'delivery', title: 'Delivery', summary: 'Timetable, rooms, assessment and certificates', slice: 4 },
  { key: 'finance', title: 'Finance', summary: 'Invoices, payments, banking and tutor pay', slice: 5 },
  { key: 'marketing', title: 'Marketing', summary: 'Discounts, products, sales and leads', slice: 7 },
  { key: 'compliance', title: 'Compliance', summary: 'AVETMISS, VET reporting and funding', slice: 6 },
  { key: 'reports', title: 'Reports', summary: 'Reports, exports and imports', slice: 8 },
  { key: 'setup', title: 'Setup', summary: 'Preferences, security and automation', slice: 8 }
];

/** The area's number, as on a campus sign: its place in the fixed order of areas, from 1. */
export const areaNumber = (key: string): number => AREAS.findIndex(area => area.key === key) + 1;

export const areaByKey = (key: string): Area | undefined => AREAS.find(area => area.key === key);

export const functionsIn = (group: GroupKey): FunctionEntry[] => FUNCTIONS.filter(entry => entry.area === group);

export const isExternal = (path: string): boolean => /^https?:\/\//.test(path);

/** Case-insensitive match on every word typed, against the function title and its area title. */
export const searchFunctions = (query: string): FunctionEntry[] => {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return FUNCTIONS.filter(entry => {
    const haystack = `${entry.title} ${areaByKey(entry.area)?.title ?? 'Help'}`.toLowerCase();
    return words.every(word => haystack.includes(word));
  });
};
