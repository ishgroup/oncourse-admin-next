import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { viewByKey, VIEWS, type RoleView } from './views';

const KEY = 'oncourse-next:view';
// The choice is a convenience for one person in one browser. Storage can be missing or refuse, so it is only tried.
const stored = (): string | null => { try { return window.localStorage.getItem(KEY); } catch { return null; } };
const store = (key: string) => { try { window.localStorage.setItem(KEY, key); } catch { /* kept for this visit only */ } };

interface Value { view: RoleView; choose: (key: string) => void }
const Context = createContext<Value>({ view: VIEWS[0] as RoleView, choose: () => undefined });

export const ViewProvider = ({ children }: { children: ReactNode }) => {
  const [key, setKey] = useState<string>(() => viewByKey(stored()).key);
  const choose = useCallback((next: string) => { const view = viewByKey(next); setKey(view.key); store(view.key); }, []);
  const value = useMemo(() => ({ view: viewByKey(key), choose }), [key, choose]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
};

export const useView = () => useContext(Context);

/** The row of views across the top. One is always chosen; choosing another changes what is shown at once. */
export const ViewBar = () => {
  const { view, choose } = useView();
  return (
    <div className="view-bar" role="group" aria-label="View for">
      <span className="view-bar-label" aria-hidden="true">View for</span>
      {VIEWS.map(item => (
        <button key={item.key} type="button" className="view-choice" data-colour={item.colour ?? undefined} aria-pressed={item.key === view.key} title={item.about} onClick={() => choose(item.key)}>{item.title}</button>
      ))}
      <span className="view-bar-note">{view.key === 'all' ? 'Choose a job to see what it needs first.' : `${view.about} This changes what is shown, not what your role may do.`}</span>
    </div>
  );
};
