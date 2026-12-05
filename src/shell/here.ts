import { listForFunction } from '../lists/definitions';
import { referenceByKey } from '../reference/definitions';

/** Functions rebuilt as a screen of their own. */
const SCREENS: Readonly<Record<string, string>> = { timetable: '/timetable' };

/** The address of a function in this client, if it has been rebuilt here: a list, a reference table, or a screen of its own. */
export const addressHere = (functionKey: string): string | undefined => {
  const list = listForFunction(functionKey);
  if (list) return `/list/${list.key}`;
  if (referenceByKey(functionKey)) return `/reference/${functionKey}`;
  return SCREENS[functionKey];
};
