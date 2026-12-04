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

const read = <T>(path: string, signal?: AbortSignal) => withRetry(() => apiRequest<T>(path, { signal }));
const base = '/list/entity/courseClass';

export const getClass = (id: string, signal?: AbortSignal) => read<ClassRecord>(`${base}/${encodeURIComponent(id)}`, signal);
export const getClassSessions = (id: string, signal?: AbortSignal) => read<ClassSession[]>(`${base}/timetable/${encodeURIComponent(id)}`, signal);
export const getClassTutors = (id: string, signal?: AbortSignal) => read<ClassTutor[]>(`${base}/tutor/${encodeURIComponent(id)}`, signal);
export const getClassCosts = (id: string, signal?: AbortSignal) => read<ClassCost[]>(`${base}/budget/${encodeURIComponent(id)}`, signal);
