import { useEffect, useState } from 'react';

/** Whether a media query matches now, kept up to date as the window changes. False where it cannot be asked. */
export const useMedia = (media: string): boolean => {
  const query = typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(media) : undefined;
  const [matches, setMatches] = useState(query?.matches ?? false);
  useEffect(() => {
    if (!query) return;
    const change = () => setMatches(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, [query]);
  return matches;
};
