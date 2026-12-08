import { useEffect, useState } from 'react';

/** How long until the clock next shows a new minute. */
export const untilNextMinute = (now: Date): number => 60000 - (now.getSeconds() * 1000 + now.getMilliseconds());

/**
 * The time, kept current to the minute while a page stays open, so "now", "on now" and the state of each roll
 * never go stale on a screen left open all day. Only what is shown follows it; what is fetched does not.
 */
export const useClock = (): Date => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer = window.setTimeout(function tick() {
      setNow(new Date());
      timer = window.setTimeout(tick, untilNextMinute(new Date()));
    }, untilNextMinute(new Date()));
    return () => window.clearTimeout(timer);
  }, []);
  return now;
};
