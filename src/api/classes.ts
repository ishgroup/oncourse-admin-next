import { apiRequest } from './http';
import { withRetry } from './retry';

/** One class, as the existing class service returns it (release 124.2.2). Only the fields this client reads. */
export interface ClassRecord {
  id: number;
  code: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  startDateTime: string | null;
  endDateTime: string | null;
  type: string;
  deliveryMode: string | null;
  fundingSource: string | null;
  isActive: boolean;
  isCancelled: boolean;
  isShownOnWeb: boolean;
  isTraineeship: boolean;
  minimumPlaces: number | null;
  maximumPlaces: number | null;
  budgetedPlaces: number | null;
  successAndQueuedEnrolmentsCount: number;
  canceledEnrolmentsCount: number;
  failedEnrolmentsCount: number;
  enrolmentsToProfitLeftCount: number | null;
  feeExcludeGST: number | null;
  deposit: number | null;
  censusDate: string | null;
  nominalHours: number | null;
  classroomHours: number | null;
  allOutcomesCount: number;
  inProgressOutcomesCount: number;
  passOutcomesCount: number;
  failedOutcomesCount: number;
  withdrawnOutcomesCount: number;
  otherOutcomesCount: number;
}

export interface ClassSession {
  id: number;
  name: string | null;
  start: string;
  end: string;
  room: string | null;
  site: string | null;
  tutors: string[];
}

export interface ClassTutor {
  id: number;
  tutorName: string;
  roleName: string | null;
  confirmedOn: string | null;
  isInPublicity: boolean;
}

export interface ClassCost {
  id: number;
  description: string | null;
  flowType: string;
  repetitionType: string;
  perUnitAmountExTax: number | null;
  actualAmount: number | null;
  contactName: string | null;
}

/** One student's mark for one session. `attendanceType` arrives worded for people ("Absent with reason"). */
export interface StudentAttendance {
  id: number;
  sessionId: number;
  contactId: number;
  contactName: string;
  attendanceType: string;
  note: string | null;
  /** Set only for a part attendance. */
  attendedFrom?: string | null;
  attendedUntil?: string | null;
}

export interface ClassAssessment {
  id: number;
  assessmentId: number;
  assessmentCode: string | null;
  assessmentName: string | null;
  releaseDate: string | null;
  dueDate: string | null;
  contactIds: number[];
  moduleIds: number[];
  submissions: { id: number; studentName: string | null; submittedOn: string | null; markedOn: string | null; grade: number | null }[];
}

export interface TrainingPlanLine {
  moduleId: number;
  moduleName: string | null;
  moduleTitle: string | null;
  sessionIds: number[];
  assessmentIds: number[];
}

const read = <T>(path: string, signal?: AbortSignal) => withRetry(() => apiRequest<T>(path, { signal }));
const base = '/list/entity/courseClass';

export const getClass = (id: string, signal?: AbortSignal) => read<ClassRecord>(`${base}/${encodeURIComponent(id)}`, signal);
export const getClassSessions = (id: string, signal?: AbortSignal) => read<ClassSession[]>(`${base}/timetable/${encodeURIComponent(id)}`, signal);
export const getClassTutors = (id: string, signal?: AbortSignal) => read<ClassTutor[]>(`${base}/tutor/${encodeURIComponent(id)}`, signal);
export const getClassCosts = (id: string, signal?: AbortSignal) => read<ClassCost[]>(`${base}/budget/${encodeURIComponent(id)}`, signal);
export const getClassAttendance = (id: string, signal?: AbortSignal) => read<StudentAttendance[]>(`${base}/attendance/student/${encodeURIComponent(id)}`, signal);
export const getClassAssessments = (id: string, signal?: AbortSignal) => read<ClassAssessment[]>(`${base}/assessment/${encodeURIComponent(id)}`, signal);
export const getClassTrainingPlan = (id: string, signal?: AbortSignal) => read<TrainingPlanLine[]>(`${base}/trainingPlan/${encodeURIComponent(id)}`, signal);

/**
 * Saves marks on a class's roll. This saves. Each line is one student's mark for one session, sent whole and
 * named by its own id; the server changes the lines it is sent and no others.
 */
export const saveAttendance = (classId: string, lines: readonly object[]) =>
  apiRequest<void>(`${base}/attendance/student/${encodeURIComponent(classId)}`, { method: 'POST', body: lines, noAnswer: true });
