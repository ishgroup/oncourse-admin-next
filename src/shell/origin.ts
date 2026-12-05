import { createContext, useContext } from 'react';
import { useLocation } from 'react-router-dom';

/** The record someone was looking at when they followed a link: its name and its address in this client. */
export interface Origin { title: string; to: string }

/** Set by a record page, so every link inside it carries where it was followed from. */
export const OriginContext = createContext<Origin | undefined>(undefined);

/** What to hand a link so the next page can say where you came from. */
export const useLinkState = (): { from: Origin } | undefined => {
  const origin = useContext(OriginContext);
  return origin ? { from: origin } : undefined;
};

/** Where this page was reached from, if it was reached by a link inside another record. */
export const useCameFrom = (): Origin | undefined => {
  const state: unknown = useLocation().state;
  const from = state && typeof state === 'object' && 'from' in state ? (state as { from: unknown }).from : undefined;
  if (!from || typeof from !== 'object') return undefined;
  const { title, to } = from as Partial<Origin>;
  // Only an address inside this client is followed back.
  return typeof title === 'string' && typeof to === 'string' && to.startsWith('/list/') ? { title, to } : undefined;
};
