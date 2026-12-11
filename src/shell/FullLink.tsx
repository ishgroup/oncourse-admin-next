import { createContext, useContext, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

/**
 * Where the full client is, for an app that is not the full client. Undefined inside the full client itself.
 * The front desk app sets it, so a link to any other screen opens that screen in the full client.
 */
const FullClientAt = createContext<string | undefined>(undefined);

/** Wraps an app that is not the full client. `at` is the full client's path, without a trailing slash. */
export const OutsideFullClient = ({ at, children }: { at: string; children: ReactNode }) => <FullClientAt.Provider value={at}>{children}</FullClientAt.Provider>;

/**
 * A link to a screen of the full client. Inside the full client it is an ordinary in-app link, exactly as before.
 * From another app it is a plain link to that screen's address in the full client.
 */
export const FullLink = ({ to, state, className, children }: { to: string; state?: unknown; className?: string; children: ReactNode }) => {
  const elsewhere = useContext(FullClientAt);
  return elsewhere === undefined
    ? <Link to={to} state={state} className={className}>{children}</Link>
    : <a href={`${elsewhere}${to}`} className={className}>{children}</a>;
};
