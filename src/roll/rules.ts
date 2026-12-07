import type { StudentAttendance } from '../api/classes';

/** The marks this screen sets. A part attendance needs exact times and stays on the existing screen. */
export const CHOICES = ['Attended', 'Absent without reason', 'Absent with reason'] as const;
export type Choice = typeof CHOICES[number];
export const CHOICE_LABEL: Readonly<Record<Choice, string>> = { Attended: 'Here', 'Absent without reason': 'Absent', 'Absent with reason': 'Absent with reason' };

/** What has been chosen for one line of the roll and not yet saved. */
export interface Draft { type?: string; note?: string }
export type Drafts = Readonly<Record<number, Draft>>;

export const markOf = (line: StudentAttendance, drafts: Drafts): string => drafts[line.id]?.type ?? line.attendanceType;
export const noteOf = (line: StudentAttendance, drafts: Drafts): string => drafts[line.id]?.note ?? line.note ?? '';

/** The lines that differ from what the server holds. Only these are sent. */
export const changed = (lines: readonly StudentAttendance[], drafts: Drafts): StudentAttendance[] =>
  lines.filter(line => markOf(line, drafts) !== line.attendanceType || noteOf(line, drafts).trim() !== (line.note ?? '').trim());

/** Students marked absent with a reason and no reason written. The server refuses these, so they are caught first. */
export const missingReasons = (lines: readonly StudentAttendance[], drafts: Drafts): StudentAttendance[] =>
  changed(lines, drafts).filter(line => markOf(line, drafts) === 'Absent with reason' && !noteOf(line, drafts).trim());

/**
 * A changed line as the server expects it: the whole line, with the new mark and note. Times belong to a part
 * attendance only, so they are sent back only where the mark is still a part attendance.
 */
export const toSave = (lines: readonly StudentAttendance[], drafts: Drafts) => changed(lines, drafts).map(line => {
  const type = markOf(line, drafts);
  const note = noteOf(line, drafts).trim();
  const partial = type === 'Partial';
  return { id: line.id, sessionId: line.sessionId, contactId: line.contactId, contactName: line.contactName, attendanceType: type, note: note || null, attendedFrom: partial ? line.attendedFrom ?? null : null, attendedUntil: partial ? line.attendedUntil ?? null : null };
});

export const tally = (lines: readonly StudentAttendance[], drafts: Drafts) => {
  const marks = lines.map(line => markOf(line, drafts));
  return {
    here: marks.filter(mark => mark === 'Attended' || mark === 'Partial').length,
    absent: marks.filter(mark => mark === 'Absent with reason' || mark === 'Absent without reason').length,
    unmarked: marks.filter(mark => mark === 'Unmarked').length
  };
};
