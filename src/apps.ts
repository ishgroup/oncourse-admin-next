/**
 * The two apps built from this repository, and where each is served on a college's address.
 * They share one sign-in (the onCourse session), one layer that talks to onCourse and one design system.
 * `vite.config.ts` and `vite.desk.config.ts` build to these same paths; a test holds them together.
 */
export const FULL_CLIENT_PATH = '/next';
export const DESK_APP_PATH = '/desk';
