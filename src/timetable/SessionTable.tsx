import { useEffect, useState } from 'react';
import { getClass, getClassAttendance, type ClassRecord, type StudentAttendance } from '../api/classes';
import { apiRequest } from '../api/http';
import { withRetry } from '../api/retry';
import { gather, inGroups, type TimetableSession } from './rules';

/**
 * Sessions across every class between two moments, read only. The server is asked twice, as the existing timetable
 * asks it: first which sessions fall in the period, then for the detail of those sessions.
 */
export const loadSessions = async (from: Date, to: Date, signal: AbortSignal): Promise<TimetableSession[]> => {
  const found = await withRetry(() => apiRequest<{ id: number }[]>('/timetable/session', { method: 'POST', body: { from: from.toISOString(), to: to.toISOString() }, signal }));
  const ids = found.map(item => item.id).filter(id => Number.isInteger(id));
  const parts = await Promise.all(inGroups(ids, 40).map(group => withRetry(() => apiRequest<TimetableSession[]>(`/timetable/session?ids=${group.join(',')}`, { signal }))));
  return parts.flat();
};


/**
 * How full each class is, and the marks of classes with a session already started. Asked for after the
 * sessions are on screen; a class whose answer does not come simply shows nothing in that place.
 */
export const useSessionExtras = (shown: readonly TimetableSession[] | undefined, now: Date) => {
  const [classes, setClasses] = useState<Record<number, ClassRecord>>({});
  const [marks, setMarks] = useState<Record<number, StudentAttendance[]>>({});
  useEffect(() => {
    if (!shown) return;
    const controller = new AbortController();
    const ids = (list: readonly TimetableSession[]) => [...new Set(list.flatMap(session => session.classId === null ? [] : [session.classId]))];
    const started = shown.filter(session => new Date(session.start) <= now);
    void gather(ids(shown), id => getClass(String(id), controller.signal)).then(found => { if (!controller.signal.aborted) setClasses(found); });
    void gather(ids(started), id => getClassAttendance(String(id), controller.signal)).then(found => { if (!controller.signal.aborted) setMarks(found); });
    return () => controller.abort();
  }, [shown, now]);
  return { classes, marks };
};
