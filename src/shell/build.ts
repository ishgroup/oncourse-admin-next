/** Which build of the client this is: set when the image is built, absent for a local build or a test. */
export interface BuildInfo { number: string; commit: string; time: string; by: string; change: string }

declare const __BUILD__: BuildInfo | undefined;

export const BUILD: BuildInfo | undefined = typeof __BUILD__ === 'undefined' ? undefined : __BUILD__;

const melbourne = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Melbourne', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });

/**
 * The label in the menu, as lines of plain text. The time is always Melbourne time, whatever the reader's own
 * clock, so two people comparing builds read the same thing. Anything not known is left out, never guessed.
 */
export const buildLines = (build: BuildInfo | undefined): { version: string; by?: string; when?: string; change?: string } => {
  if (!build || (!build.number && !build.commit)) return { version: 'Local build' };
  const moment = build.time ? new Date(build.time) : undefined;
  return {
    version: [build.number && `Build ${build.number}`, build.commit].filter(Boolean).join(' · '),
    by: build.by ? `Last updated by ${build.by}` : undefined,
    when: moment && !Number.isNaN(moment.getTime()) ? `${melbourne.format(moment).replace(/ /g, ' ')} Melbourne time` : undefined,
    change: build.change || undefined
  };
};
