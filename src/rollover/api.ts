import { getClassSessions } from '../api/classes';
import { apiRequest } from '../api/http';
import { loadSessions } from '../timetable/SessionTable';
import { gather } from '../timetable/rules';
import { closures, findings, moved, sourceSearch, type Finding, type Holiday, type Slot, type SourceClass } from './rules';

export const MOST = 300;
const COLUMNS = 'course.name,uniqueCode,startDateTime,validEnrolmentCount,maximumPlaces,isCancelled';
const number = (value: string | null | undefined) => value === null || value === undefined || value === '' || Number.isNaN(Number(value)) ? null : Number(value);

/** Classes that started in a period. Read only. Answers with at most `MOST`, and says whether there were more. */
export const findSource = async (from: string, to: string, typed: string, signal?: AbortSignal): Promise<{ classes: SourceClass[]; more: boolean }> => {
  const answer = await apiRequest<{ rows?: { id: string; values: (string | null)[] }[] }>(`/list/plain?entity=CourseClass&columns=${COLUMNS}&search=${encodeURIComponent(sourceSearch(from, to, typed))}&pageSize=${MOST + 1}&sortings=startDateTime&ascending=true`, { signal });
  const classes = (answer.rows ?? []).map(row => ({ id: Number(row.id), name: row.values[0] ?? 'Class', code: row.values[1] ?? '', starts: row.values[2] ?? null, enrolled: number(row.values[3]), maximum: number(row.values[4]), cancelled: row.values[5] === 'true' }));
  return { classes: classes.slice(0, MOST), more: classes.length > MOST };
};

export interface Planned { source: SourceClass; sessions: number; firstNew: Date | null; lastNew: Date | null; findings: Finding[]; unread: boolean }

/**
 * Works out where each chosen class's sessions would land and what would need fixing there. It reads sessions,
 * holidays and the timetable at the new dates. It creates nothing.
 */
export const plan = async (chosen: readonly SourceClass[], days: number, signal?: AbortSignal): Promise<{ planned: Planned[]; holidaysRead: boolean; timetableRead: boolean }> => {
  const read = await gather(chosen.map(item => item.id), id => getClassSessions(String(id), signal));
  const slots = new Map<number, Slot[]>(chosen.map(item => [item.id, (read[item.id] ?? []).flatMap(session => {
    const start = new Date(session.start), end = new Date(session.end);
    return Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) ? [] : [{ classId: item.id, start: moved(start, days), end: moved(end, days), room: session.room, site: session.site, tutors: session.tutors }];
  })]));
  const all = [...slots.values()].flat();
  if (all.length === 0) return { planned: chosen.map(source => ({ source, sessions: 0, firstNew: null, lastNew: null, findings: [], unread: !(source.id in read) })), holidaysRead: true, timetableRead: true };
  const from = new Date(Math.min(...all.map(slot => slot.start.getTime()))), to = new Date(Math.max(...all.map(slot => slot.end.getTime())));
  const [holidays, existing] = await Promise.all([
    apiRequest<Holiday[]>('/holiday', { signal }).then(list => Array.isArray(list) ? list : [], () => undefined),
    loadSessions(moved(from, 0), moved(to, 1), signal ?? new AbortController().signal).then(list => list, () => undefined)
  ]);
  const closed = closures(holidays ?? [], from, to);
  const label = new Map(chosen.map(item => [item.id, `${item.name} ${item.code} (in this run)`]));
  const others = [
    ...all.map(slot => ({ ...slot, label: label.get(slot.classId) ?? 'another class in this run' })),
    ...(existing ?? []).flatMap(session => session.classId === null ? [] : [{ classId: -session.classId, start: new Date(session.start), end: new Date(session.end), room: session.room ?? null, site: session.site ?? null, tutors: session.tutors ?? [], label: `${session.name ?? 'a class'} ${session.code ?? ''}`.trim() }])
  ];
  return {
    holidaysRead: holidays !== undefined, timetableRead: existing !== undefined,
    planned: chosen.map(source => {
      const mine = (slots.get(source.id) ?? []).sort((a, b) => a.start.getTime() - b.start.getTime());
      return { source, sessions: mine.length, firstNew: mine[0]?.start ?? null, lastNew: mine[mine.length - 1]?.end ?? null, findings: findings(mine, closed, others), unread: !(source.id in read) };
    })
  };
};
