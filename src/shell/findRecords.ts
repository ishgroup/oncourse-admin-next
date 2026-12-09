import { apiRequest } from '../api/http';
import { buildSearch } from '../lists/rules';

/** One record found from the search box in the top bar. */
export interface FoundRecord { key: string; title: string; kind: string; to: string }

interface Source { functionKey: string; entity: string; kind: string; columns: string[]; fields: string[]; title: (values: (string | null)[]) => string; to: (id: string) => string; numeric?: boolean }

/** The kinds of record the top search looks in, with the list each belongs to. A role only searches lists it may open. */
export const SOURCES: readonly Source[] = [
  { functionKey: 'contacts', entity: 'Contact', kind: 'Person', columns: ['firstName', 'lastName', 'email'], fields: ['firstName', 'lastName', 'email'],
    title: values => [[values[0], values[1]].filter(Boolean).join(' ') || 'No name', values[2]].filter(Boolean).join(' · '), to: id => `/list/contacts/${id}` },
  { functionKey: 'courses', entity: 'Course', kind: 'Course', columns: ['name', 'code'], fields: ['name', 'code'],
    title: values => [values[0] ?? 'Course', values[1]].filter(Boolean).join(' · '), to: id => `/list/courses/${id}` },
  { functionKey: 'classes', entity: 'CourseClass', kind: 'Class', columns: ['course.name', 'uniqueCode'], fields: ['course.name', 'course.code', 'code'],
    title: values => [values[0] ?? 'Class', values[1]].filter(Boolean).join(' · '), to: id => `/list/classes/${id}` },
  { functionKey: 'invoices', entity: 'AbstractInvoice', kind: 'Invoice', columns: ['invoiceNumber', 'contact.fullName'], fields: [], numeric: true,
    title: values => [`Invoice ${values[0] ?? ''}`.trim(), values[1]].filter(Boolean).join(' · '), to: id => `/list/invoices/${id}` }
];

const PER_KIND = 5;

/** The question for one kind of record. What was typed is always quoted; an invoice is only looked for by a whole number. */
export const questionFor = (source: Source, typed: string): string | undefined => {
  const text = typed.trim();
  if (source.numeric) return /^\d{1,9}$/.test(text) ? `invoiceNumber == ${text}` : undefined;
  return buildSearch(text, source.fields);
};

/**
 * Records matching what was typed, a few of each kind, from the lists this role may open. One kind failing does
 * not lose the others. Read only.
 */
export const findRecords = async (typed: string, may: (functionKey: string) => boolean, signal?: AbortSignal): Promise<FoundRecord[]> => {
  const asked = SOURCES.filter(source => may(source.functionKey)).flatMap(source => { const search = questionFor(source, typed); return search ? [{ source, search }] : []; });
  const answers = await Promise.all(asked.map(({ source, search }) =>
    apiRequest<{ rows?: { id: string; values: (string | null)[] }[] }>(`/list/plain?entity=${source.entity}&columns=${source.columns.join(',')}&search=${encodeURIComponent(search)}&pageSize=${PER_KIND}`, { signal })
      .then(answer => (answer.rows ?? []).map(row => ({ key: `${source.entity}/${row.id}`, title: source.title(row.values), kind: source.kind, to: source.to(row.id) })), () => [] as FoundRecord[])));
  return answers.flat();
};
