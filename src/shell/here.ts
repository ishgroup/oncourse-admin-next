import { listForFunction } from '../lists/definitions';
import { referenceByKey } from '../reference/definitions';

/** The address of a function in this client, if it has been rebuilt here: a list, or a reference table. */
export const addressHere = (functionKey: string): string | undefined => {
  const list = listForFunction(functionKey);
  if (list) return `/list/${list.key}`;
  return referenceByKey(functionKey) ? `/reference/${functionKey}` : undefined;
};
