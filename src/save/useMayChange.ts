import { useEffect, useState } from 'react';
import { checkAccess } from '../api/access';
import { API_ROOT } from '../api/http';

/**
 * Whether this person's role may save to a path. While it is not known, and when the question gets no answer, the
 * answer is yes: the control shows and the server judges the real save. Only a clear no hides it.
 */
export const useMayChange = (path: string, method: 'PUT' | 'POST' = 'PUT'): boolean => {
  const [may, setMay] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    checkAccess(`${API_ROOT}${path}`, method, controller.signal).then(answer => { if (!controller.signal.aborted) setMay(answer); }, () => undefined);
    return () => controller.abort();
  }, [path, method]);
  return may;
};
