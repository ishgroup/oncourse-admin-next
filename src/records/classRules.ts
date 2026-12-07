import type { ClassAssessment, ClassRecord, ClassSession, StudentAttendance } from '../api/classes';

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

/** How full a class is, in four bands. */
export type FillBand = 'below' | 'low' | 'good' | 'strong';

export interface Fill {
  band: FillBand;
  /** Filled places to draw, never more than the maximum. */
  filled: number;
  /** One square for each place up to this many; a single bar above it. */
  squares: boolean;
  /** The band in words, for anyone who cannot tell the colours apart. */
  words: string;
}

/** Most places drawn as one square each. */
export const MOST_SQUARES = 20;

/**
 * How full a class is, as a colour band.
 * Red: below the class's minimum to run, or, with no minimum set, a third full or less.
 * Amber: under 60%. Light green: 60% to under 90%. Dark green: 90% or more.
 * Nothing for a class with no maximum, or a cancelled class.
 */
export const classFill = ({ enrolled, maximum, minimum, cancelled = false }: { enrolled: number; maximum: number | null; minimum: number | null; cancelled?: boolean }): Fill | undefined => {
  if (cancelled || maximum === null || maximum <= 0) return undefined;
  const count = Math.max(0, enrolled);
  const share = count / maximum;
  const short = minimum !== null && minimum > 0 ? count < minimum : count <= maximum / 3;
  const band: FillBand = short ? 'below' : share >= 0.9 ? 'strong' : share >= 0.6 ? 'good' : 'low';
  const words = {
    below: minimum !== null && minimum > 0 ? 'below the minimum to run' : 'a third full or less',
    low: 'under 60% full',
    good: '60% full or more',
    strong: count >= maximum ? 'full' : '90% full or more',
  }[band];
  return { band, filled: Math.min(count, maximum), squares: maximum <= MOST_SQUARES, words };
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

export interface AttendanceRow {
  contactId: number;
  name: string;
  attended: number;
  partial: number;
  absentWithReason: number;
  absentWithoutReason: number;
  /** Sessions already held that nobody has marked for this student. */
  unmarked: number;
  /** Share of marked sessions the student came to, whole or part, 0 to 100. Null when none are marked. */
  rate: number | null;
}

const rateOf = (came: number, marked: number): number | null => marked === 0 ? null : Math.round((came / marked) * 100);

/**
 * Each student's attendance across the sessions already held. A session still to come is not counted at all:
 * it is neither absent nor unmarked. A part attendance counts as coming. The rate is of marked sessions only,
 * so unmarked rolls lower nobody's rate; they are counted separately because they are work still to do.
 */
export const attendanceRows = (marks: readonly StudentAttendance[], sessions: readonly ClassSession[], now: Date = new Date()): AttendanceRow[] => {
  const held = new Set(sessions.filter(session => new Date(session.start) <= now).map(session => session.id));
  const rows = new Map<number, AttendanceRow>();
  for (const mark of marks) {
    if (!held.has(mark.sessionId)) continue;
    const row = rows.get(mark.contactId) ?? { contactId: mark.contactId, name: mark.contactName, attended: 0, partial: 0, absentWithReason: 0, absentWithoutReason: 0, unmarked: 0, rate: null };
    if (mark.attendanceType === 'Attended') row.attended++;
    else if (mark.attendanceType === 'Partial') row.partial++;
    else if (mark.attendanceType === 'Absent with reason') row.absentWithReason++;
    else if (mark.attendanceType === 'Absent without reason') row.absentWithoutReason++;
    else row.unmarked++;
    rows.set(mark.contactId, row);
  }
  return [...rows.values()]
    .map(row => ({ ...row, rate: rateOf(row.attended + row.partial, row.attended + row.partial + row.absentWithReason + row.absentWithoutReason) }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

export interface AttendanceTotals {
  sessionsHeld: number;
  /** Across all students, share of marked sessions attended. Null when nothing is marked. */
  rate: number | null;
  /** Student-sessions already held and not yet marked. */
  unmarked: number;
}

export const attendanceTotals = (rows: readonly AttendanceRow[], sessions: readonly ClassSession[], now: Date = new Date()): AttendanceTotals => {
  const came = rows.reduce((sum, row) => sum + row.attended + row.partial, 0);
  const marked = came + rows.reduce((sum, row) => sum + row.absentWithReason + row.absentWithoutReason, 0);
  return {
    sessionsHeld: sessions.filter(session => new Date(session.start) <= now).length,
    rate: rateOf(came, marked),
    unmarked: rows.reduce((sum, row) => sum + row.unmarked, 0)
  };
};

export interface AssessmentProgress {
  submitted: number;
  marked: number;
  /** Submitted and waiting for a mark. */
  toMark: number;
  /** Past its due date. */
  overdue: boolean;
}

export const assessmentProgress = (assessment: Pick<ClassAssessment, 'submissions' | 'dueDate'>, now: Date = new Date()): AssessmentProgress => {
  const submitted = assessment.submissions.filter(submission => submission.submittedOn).length;
  const marked = assessment.submissions.filter(submission => submission.markedOn).length;
  return {
    submitted,
    marked,
    toMark: assessment.submissions.filter(submission => submission.submittedOn && !submission.markedOn).length,
    overdue: assessment.dueDate ? new Date(assessment.dueDate) < now : false
  };
};
