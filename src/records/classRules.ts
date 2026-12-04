import type { ClassRecord, ClassSession } from '../api/classes';

/** The code a class is known by: the course code and the class's own code, as in "BSB40120-3". */
export const classCode = ({ courseCode, code }: Pick<ClassRecord, 'courseCode' | 'code'>): string => `${courseCode}-${code}`;

export type Tone = 'attention' | 'success' | 'neutral';
export interface Standing { label: string; tone: Tone }

/** Where a class stands, in the order a person needs to know it. Cancelled outranks everything. */
export const classStanding = (record: Pick<ClassRecord, 'isCancelled' | 'isActive' | 'isShownOnWeb' | 'endDateTime'>, now: Date = new Date()): Standing[] => {
  if (record.isCancelled) return [{ label: 'Cancelled', tone: 'attention' }];
  const standing: Standing[] = [];
  const ended = record.endDateTime ? new Date(record.endDateTime) < now : false;
  if (ended) standing.push({ label: 'Finished', tone: 'neutral' });
  if (!record.isActive) standing.push({ label: 'Enrolments closed', tone: 'neutral' });
  standing.push(record.isShownOnWeb ? { label: 'Shown on the website', tone: 'success' } : { label: 'Not on the website', tone: 'neutral' });
  return standing;
};

export interface Places {
  enrolled: number;
  maximum: number | null;
  minimum: number | null;
  /** Places still open. Null when the class has no maximum. Never below zero. */
  left: number | null;
  /** Share of the maximum that is filled, 0 to 100. */
  percent: number;
  note: { text: string; tone: Tone } | undefined;
}

/** How full a class is, and the one thing about that worth saying. */
export const classPlaces = (record: Pick<ClassRecord, 'successAndQueuedEnrolmentsCount' | 'maximumPlaces' | 'minimumPlaces' | 'isCancelled'>): Places => {
  const enrolled = record.successAndQueuedEnrolmentsCount;
  const maximum = record.maximumPlaces;
  const minimum = record.minimumPlaces;
  const left = maximum === null ? null : Math.max(0, maximum - enrolled);
  const percent = maximum && maximum > 0 ? Math.min(100, Math.round((enrolled / maximum) * 100)) : 0;
  let note: Places['note'];
  if (!record.isCancelled) {
    if (maximum !== null && enrolled > maximum) note = { text: `Over the maximum by ${enrolled - maximum}`, tone: 'attention' };
    else if (left === 0) note = { text: 'Full', tone: 'success' };
    else if (minimum !== null && enrolled < minimum) note = { text: `${minimum - enrolled} more needed to reach the minimum of ${minimum}`, tone: 'attention' };
  }
  return { enrolled, maximum, minimum, left, percent, note };
};

/** Sessions in the order they happen. */
export const inOrder = (sessions: readonly ClassSession[]): ClassSession[] => [...sessions].sort((a, b) => a.start.localeCompare(b.start));

/** Length of a session in hours, to one decimal place. Zero when the times make no sense. */
export const sessionHours = ({ start, end }: Pick<ClassSession, 'start' | 'end'>): number => {
  const milliseconds = new Date(end).getTime() - new Date(start).getTime();
  return Number.isFinite(milliseconds) && milliseconds > 0 ? Math.round(milliseconds / 360000) / 10 : 0;
};

/** The next session that has not started, if any. */
export const nextSession = (sessions: readonly ClassSession[], now: Date = new Date()): ClassSession | undefined =>
  inOrder(sessions).find(session => new Date(session.start) >= now);
