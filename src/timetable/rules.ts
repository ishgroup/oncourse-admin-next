export interface TimetableSession {
  id: number;
  name: string | null;
  code: string | null;
  room: string | null;
  site: string | null;
  tutors: string[] | null;
  classId: number | null;
  start: string;
  end: string;
}

const DAYS = 14;
const dayHeading = new Intl.DateTimeFormat('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
const shortDay = new Intl.DateTimeFormat('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
const clock = new Intl.DateTimeFormat('en-AU', { hour: 'numeric', minute: '2-digit' });

/** The two weeks on screen: from the start of today, moved by whole fortnights. `to` is the first moment after. */
export const fortnight = (now: Date, offset: number): { from: Date; to: Date; label: string } => {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset * DAYS);
  const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + DAYS);
  const last = new Date(to.getFullYear(), to.getMonth(), to.getDate() - 1);
  return { from, to, label: `${shortDay.format(from)} to ${shortDay.format(last)}` };
};

const dayKey = (at: Date) => `${at.getFullYear()}-${at.getMonth()}-${at.getDate()}`;

/** Sessions in time order, gathered under the day each starts on. Days with nothing are left out. */
export const byDay = (sessions: readonly TimetableSession[], now: Date): { key: string; heading: string; today: boolean; sessions: TimetableSession[] }[] => {
  const days = new Map<string, { key: string; heading: string; today: boolean; sessions: TimetableSession[] }>();
  for (const session of [...sessions].sort((a, b) => a.start.localeCompare(b.start))) {
    const at = new Date(session.start);
    if (Number.isNaN(at.getTime())) continue;
    const key = dayKey(at);
    const day = days.get(key) ?? { key, heading: dayHeading.format(at), today: key === dayKey(now), sessions: [] };
    day.sessions.push(session);
    days.set(key, day);
  }
  return [...days.values()];
};

export const timeRange = (session: Pick<TimetableSession, 'start' | 'end'>): string => {
  const start = new Date(session.start);
  const end = new Date(session.end);
  if (Number.isNaN(start.getTime())) return '';
  return Number.isNaN(end.getTime()) ? clock.format(start) : `${clock.format(start)} to ${clock.format(end)}`;
};

export const whereHeld = ({ room, site }: Pick<TimetableSession, 'room' | 'site'>): string => [room, site].filter(Boolean).join(', ');

/** Ids in groups small enough to ask for in one address. */
export const inGroups = <T,>(items: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, index * size + size));

export interface Cue { text: string; tone: 'success' | 'attention' | 'plain' }

/** Where a session of today stands against the clock. Nothing is said about other days. */
export const nowCue = (session: Pick<TimetableSession, 'start' | 'end'>, now: Date): Cue | undefined => {
  const start = new Date(session.start), end = new Date(session.end);
  if (Number.isNaN(start.getTime()) || dayKey(start) !== dayKey(now)) return undefined;
  if (now >= start && (Number.isNaN(end.getTime()) || now < end)) return { text: 'On now', tone: 'success' };
  if (now < start) {
    const minutes = Math.round((start.getTime() - now.getTime()) / 60000);
    const hours = Math.floor(minutes / 60), rest = minutes % 60;
    return { text: `Starts in ${[hours > 0 ? `${hours} h` : '', rest > 0 || hours === 0 ? `${rest} min` : ''].filter(Boolean).join(' ')}`, tone: 'plain' };
  }
  return { text: 'Finished', tone: 'plain' };
};

/**
 * Whether the roll of a session that has started is marked. Each enrolled student has one line per session, so
 * a session with no line marked has not had its roll taken. Nothing is said before a session starts, or when
 * the marks could not be read.
 */
export const rollState = (session: Pick<TimetableSession, 'id' | 'start'>, marks: readonly { sessionId: number; attendanceType: string }[] | undefined, now: Date): Cue | undefined => {
  const start = new Date(session.start);
  if (!marks || Number.isNaN(start.getTime()) || start > now) return undefined;
  const lines = marks.filter(mark => mark.sessionId === session.id);
  if (lines.length === 0) return undefined;
  const marked = lines.filter(line => line.attendanceType !== 'Unmarked');
  const here = marked.filter(line => line.attendanceType === 'Attended' || line.attendanceType === 'Partial').length;
  if (marked.length === 0) return { text: 'Roll not marked', tone: 'attention' };
  if (marked.length < lines.length) return { text: `Roll part marked: ${marked.length} of ${lines.length}`, tone: 'attention' };
  return { text: `Roll marked: ${here} of ${lines.length} here`, tone: 'success' };
};

/** How many sessions still need a room or a tutor. */
export const gaps = (sessions: readonly TimetableSession[]): number => sessions.filter(session => !whereHeld(session) || !(session.tutors ?? []).length).length;

/** Runs the work a few at a time, and leaves out whatever fails: a missing answer is shown as nothing. */
export const gather = async <T,>(ids: readonly number[], load: (id: number) => Promise<T>, concurrency = 6): Promise<Record<number, T>> => {
  const found: Record<number, T> = {};
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, ids.length) }, async () => {
    while (next < ids.length) {
      const id = ids[next++];
      if (id === undefined) return;
      try { found[id] = await load(id); } catch { /* left out */ }
    }
  }));
  return found;
};
