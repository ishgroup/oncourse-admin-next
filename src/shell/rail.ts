import { listByKey } from '../lists/definitions';
import { areaByKey } from '../registry';
/**
 * The main menu, grouped by the jobs a college does (from the onCourse design system's side menu, decision 60).
 * The most used places are one click away; everything else is under All areas, and the registry test still
 * holds that nothing on the existing menu is lost. A role sees only what it may open.
 */
export interface RailItem {
  key: string;
  title: string;
  /** Where it goes in this client. */
  to: string;
  /** A function in the registry, when the item is one: its access decides whether the role sees it. */
  functionKey?: string;
  /** What the count beside it says, when it has one. */
  count?: 'overdue-invoices' | 'failing-scripts';
}

export interface RailGroup { title: string; items: readonly RailItem[] }

export const RAIL: readonly RailGroup[] = [
  { title: 'Teach', items: [
    { key: 'courses', title: 'Courses', to: '/list/courses', functionKey: 'courses' },
    { key: 'classes', title: 'Classes', to: '/list/classes', functionKey: 'classes' },
    { key: 'timetable', title: 'Timetable', to: '/timetable', functionKey: 'timetable' }
  ] },
  { title: 'Front desk', items: [
    { key: 'desk', title: 'Front desk', to: '/desk' },
    { key: 'contacts', title: 'Contacts', to: '/list/contacts', functionKey: 'contacts' },
    { key: 'enrolments', title: 'Enrolments', to: '/list/enrolments', functionKey: 'enrolments' }
  ] },
  { title: 'Training', items: [
    { key: 'outcomes', title: 'Outcomes', to: '/list/outcomes', functionKey: 'outcomes' },
    { key: 'certificates', title: 'Certificates', to: '/list/certificates', functionKey: 'certificates' }
  ] },
  { title: 'Money', items: [
    { key: 'invoices', title: 'Invoices', to: '/list/invoices', functionKey: 'invoices', count: 'overdue-invoices' },
    { key: 'payments', title: 'Payments', to: '/list/paymentsIn', functionKey: 'paymentsIn' }
  ] },
  { title: 'Grow', items: [
    { key: 'marketing', title: 'Marketing', to: '/area/marketing' },
    { key: 'automation', title: 'Automation', to: '/scheduled', functionKey: 'automation', count: 'failing-scripts' }
  ] }
];

/** The groups a role sees: items it may not open are left out, and a group left empty goes too. */
export const railFor = (canOpen: (functionKey: string) => boolean, canEnrol: boolean): RailGroup[] =>
  RAIL.flatMap(group => {
    const items = group.items.filter(item => item.key === 'desk' ? canEnrol : !item.functionKey || canOpen(item.functionKey));
    return items.length > 0 ? [{ ...group, items }] : [];
  });

/** A count is shown only when there is something to act on, and large numbers are capped so the menu stays narrow. */
export const countLabel = (count: number | undefined): string | undefined =>
  count === undefined || count <= 0 ? undefined : count > 99 ? '99+' : String(count);

/** One step of the trail in the top bar. A step with `to` is a link back to that place; the last step is where you are. */
export interface TrailStep { title: string; to?: string }

/** Pages outside the menu and the lists, by where they sit. */
const FIXED: Readonly<Record<string, TrailStep[]>> = {
  '/areas': [{ title: 'All areas' }],
  '/quote': [{ title: 'Front desk', to: '/desk' }, { title: 'Price an enrolment' }],
  '/people/new': [{ title: 'Front desk' }, { title: 'Contacts', to: '/list/contacts' }, { title: 'Add a person' }],
  '/rollover': [{ title: 'Teach' }, { title: 'Classes', to: '/list/classes' }, { title: 'Roll into a new period' }],
  '/users': [{ title: 'All areas', to: '/areas' }, { title: 'Users' }],
  '/design': [{ title: 'All areas', to: '/areas' }, { title: 'Design system' }]
};

/**
 * Where you are, as steps from the menu down to this page. Every step above the page itself is a link, so there is
 * always a way up: a record leads back to its list, a list outside the menu leads back to All areas. A record's own
 * name is the page heading, so the trail stops at its list.
 */
export const trailFor = (pathname: string): TrailStep[] => {
  if (pathname === '/') return [{ title: 'Dashboard' }];
  const fixed = FIXED[pathname];
  if (fixed) return fixed;
  const roll = /^\/roll\/(\d+)\//.exec(pathname);
  if (roll) return [{ title: 'Teach' }, { title: 'Classes', to: '/list/classes' }, { title: 'Class', to: `/list/classes/${roll[1]}` }, { title: 'Roll' }];
  const area = /^\/area\/([^/]+)/.exec(pathname);
  if (area) return [{ title: 'All areas', to: '/areas' }, { title: areaByKey(area[1] ?? '')?.title ?? 'Area' }];
  if (pathname.startsWith('/reference/')) return [{ title: 'All areas', to: '/areas' }, { title: 'Reference' }];
  // The full list with every filter sits under the short list of the same name.
  const full = /^\/lists\/([^/]+)/.exec(pathname);
  const place = full ? `/list/${full[1]}` : pathname;
  const match = RAIL.flatMap(group => group.items.map(item => ({ group: group.title, item })))
    .filter(({ item }) => place === item.to || place.startsWith(`${item.to}/`))
    .sort((a, b) => b.item.to.length - a.item.to.length)[0];
  const deeper = (to: string) => pathname !== to;
  if (match) {
    const item: TrailStep = deeper(match.item.to) ? { title: match.item.title, to: match.item.to } : { title: match.item.title };
    const head = match.group === match.item.title ? [item] : [{ title: match.group }, item];
    return full ? [...head, { title: 'All filters and columns' }] : head;
  }
  const list = /^\/list\/([^/]+)(\/.+)?$/.exec(place);
  const found = list ? listByKey(list[1] ?? '') : undefined;
  if (list && found) {
    const to = `/list/${found.key}`;
    const item: TrailStep = deeper(to) ? { title: found.title, to } : { title: found.title };
    return [{ title: 'All areas', to: '/areas' }, item, ...(full ? [{ title: 'All filters and columns' }] : [])];
  }
  return [];
};

/** The trail as one line of text. */
export const crumbFor = (pathname: string): string => trailFor(pathname).map(step => step.title).join(' / ');

