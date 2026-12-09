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

/** Where you are, as the top bar says it: the menu group and place ("Teach / Classes"), or the page alone. */
export const crumbFor = (pathname: string): string => {
  if (pathname === '/') return 'Dashboard';
  const match = RAIL.flatMap(group => group.items.map(item => ({ group: group.title, item })))
    .filter(({ item }) => pathname === item.to || pathname.startsWith(`${item.to}/`))
    .sort((a, b) => b.item.to.length - a.item.to.length)[0];
  if (!match) return pathname.startsWith('/area') ? 'All areas' : '';
  return match.group === match.item.title ? match.item.title : `${match.group} / ${match.item.title}`;
};
