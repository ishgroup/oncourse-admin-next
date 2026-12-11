import { apiRequest } from './http';

/**
 * The college's name, as set in its onCourse preferences (the existing preference service, read only: any signed-in
 * user may read it). Undefined if it is not set or cannot be read; the name is a label, never needed to work.
 */
export const getCollegeName = async (signal?: AbortSignal): Promise<string | undefined> => {
  try {
    const found = await apiRequest<{ uniqueKey?: string | null; valueString?: string | null }[]>('/preference?search=college.name', { signal });
    const name = (Array.isArray(found) ? found : []).find(item => item.uniqueKey === 'college.name')?.valueString?.trim();
    return name || undefined;
  } catch {
    return undefined;
  }
};
