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
