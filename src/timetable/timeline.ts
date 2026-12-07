import type { TimetableSession } from './rules';

/**
 * Placing one day's sessions on a timeline: which hours it spans, one row per room, where each session sits,
 * and where "now" falls. Plain functions, tested on their own; the screen only draws what these return.
 */

/** The hours shown, as hours of the day (8 = 8 am, 21.5 = 9:30 pm). */
export interface Span { from: number; to: number }

const hourOf = (at: Date) => at.getHours() + at.getMinutes() / 60;
const valid = (text: string) => !Number.isNaN(new Date(text).getTime());
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/**
 * The working day, 8 am to 6 pm, widened to whole hours to take in every session of the day.
 * A session running past midnight is shown to the end of the day.
 */
export const daySpan = (sessions: readonly Pick<TimetableSession, 'start' | 'end'>[], day: Date): Span => {
  let from = 8, to = 18;
  for (const session of sessions) {
    if (!valid(session.start)) continue;
    const start = new Date(session.start);
    if (!sameDay(start, day)) continue;
    from = Math.min(from, Math.floor(hourOf(start)));
    const end = valid(session.end) ? new Date(session.end) : start;
    to = Math.max(to, sameDay(end, day) ? Math.ceil(hourOf(end)) : 24);
  }
  return { from: Math.max(0, from), to: Math.min(24, Math.max(to, from + 1)) };
};

/** Where a moment falls across the span, as a share from 0 to 100. */
const share = (hour: number, span: Span) => Math.min(100, Math.max(0, ((hour - span.from) / (span.to - span.from)) * 100));

/** Where a session sits: its left edge and width as shares of the span. Very short sessions keep a visible width. */
export const placed = (session: Pick<TimetableSession, 'start' | 'end'>, span: Span, day: Date): { left: number; width: number } => {
  const start = new Date(session.start);
  const end = valid(session.end) ? new Date(session.end) : start;
  const left = share(hourOf(start), span);
  const right = sameDay(end, day) ? share(hourOf(end), span) : 100;
  return { left, width: Math.max(right - left, 2) };
};

/** Where "now" falls, or nothing when it is another day or outside the hours shown. */
export const nowAt = (now: Date, span: Span, day: Date): number | undefined => {
  if (!sameDay(now, day)) return undefined;
  const hour = hourOf(now);
  return hour < span.from || hour > span.to ? undefined : share(hour, span);
};

/** The hour marks along the top: every hour for a short day, every two hours for a long one. */
export const hourMarks = (span: Span): { hour: number; left: number; label: string }[] => {
  const step = span.to - span.from > 10 ? 2 : 1;
  const marks: { hour: number; left: number; label: string }[] = [];
  for (let hour = Math.ceil(span.from / step) * step; hour < span.to; hour += step) {
    const twelve = hour % 12 === 0 ? 12 : hour % 12;
    const label = hour === 0 ? '12 am' : hour === 12 ? '12 pm' : marks.length === 0 || hour === 12 ? `${twelve} ${hour < 12 ? 'am' : 'pm'}` : String(twelve);
    marks.push({ hour, left: share(hour, span), label });
  }
  return marks;
};

/** One room's row. Sessions that overlap in the same room go on lines of their own, so a clash is seen, not hidden. */
export interface Lane<T> { key: string; room: string | null; site: string | null; lines: T[][]; clash: boolean }

export const roomLanes = <T extends Pick<TimetableSession, 'room' | 'site' | 'start' | 'end'>>(sessions: readonly T[]): Lane<T>[] => {
  const byRoom = new Map<string, T[]>();
  for (const session of sessions) {
    const key = session.room ? `${session.room}|${session.site ?? ''}` : '|none';
    byRoom.set(key, [...(byRoom.get(key) ?? []), session]);
  }
  const lanes: Lane<T>[] = [];
  for (const [key, list] of byRoom) {
    const ordered = [...list].sort((a, b) => a.start.localeCompare(b.start));
    const lines: T[][] = [];
    for (const session of ordered) {
      const free = lines.find(line => { const last = line[line.length - 1]; return last !== undefined && last.end <= session.start; });
      if (free) free.push(session); else lines.push([session]);
    }
    const first = ordered[0];
    lanes.push({ key, room: first?.room ?? null, site: first?.room ? first.site ?? null : null, lines, clash: key !== '|none' && lines.length > 1 });
  }
  // Rooms in the order their day starts; sessions with no room set come last.
  return lanes.sort((a, b) => (a.key === '|none' ? 1 : 0) - (b.key === '|none' ? 1 : 0) || (a.lines[0]?.[0]?.start ?? '').localeCompare(b.lines[0]?.[0]?.start ?? ''));
};
