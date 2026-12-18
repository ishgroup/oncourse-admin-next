/**
 * Whose onCourse this is, for the sign-in page: the college's name and, where it has one, its logo.
 *
 * The server tells nobody anything before they sign in, so this cannot come from onCourse. It comes from a small
 * file, `brand.json`, placed beside the client when it is deployed for a college. A deployment without the file
 * shows plain onCourse. Nothing here is a secret and nothing here is trusted: the name is shown as text, and the
 * logo may only be a picture sitting beside the client.
 */
export interface Brand { name: string; logo?: string }

const LOGO = /^[a-z0-9][a-z0-9._-]{0,60}\.(svg|png|webp)$/i;

/** Reads what the file says, keeping only what is safe to show. Anything unexpected gives no brand at all. */
export const readBrand = (value: unknown): Brand | undefined => {
  if (typeof value !== 'object' || value === null) return undefined;
  const { name, logo } = value as { name?: unknown; logo?: unknown };
  if (typeof name !== 'string') return undefined;
  const tidy = name.replace(/\s+/g, ' ').trim();
  if (tidy.length === 0 || tidy.length > 80) return undefined;
  return typeof logo === 'string' && LOGO.test(logo) ? { name: tidy, logo } : { name: tidy };
};

/** Up to two letters to stand in for a logo: "Riverbend Community College" gives "RC". */
export const initialsFor = (name: string): string => {
  const words = name.split(' ').filter(word => /^[\p{L}\p{N}]/u.test(word) && !/^(of|the|and|for|at)$/i.test(word));
  return words.slice(0, 2).map(word => [...word][0]?.toUpperCase() ?? '').join('');
};

/**
 * Fetches the file from beside the client. No cookies are sent. Missing, unreadable or not what was expected all
 * mean the same thing: no brand, and the page shows plain onCourse.
 */
export const loadBrand = async (base: string = import.meta.env.BASE_URL, signal?: AbortSignal): Promise<Brand | undefined> => {
  try {
    const response = await fetch(`${base.endsWith('/') ? base : `${base}/`}brand.json`, { credentials: 'omit', signal });
    if (!response.ok) return undefined;
    return readBrand(JSON.parse(await response.text()));
  } catch {
    return undefined;
  }
};
