import { useEffect, useState } from 'react';

/** How long typing must pause before a search is run, so each keystroke is not a request. */
export const TYPING_PAUSE = 300;

/** The value as it was once it had stopped changing for `pause` milliseconds. */
export const useLater = <T,>(value: T, pause = TYPING_PAUSE): T => {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), pause);
    return () => window.clearTimeout(timer);
  }, [value, pause]);
  return settled;
};

/** Whether typed text is enough to search on while typing: one letter matches too much to be useful. */
export const worthSearching = (typed: string): boolean => typed.trim().length >= 2;
