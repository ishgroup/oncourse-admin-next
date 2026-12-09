/**
 * The onCourse design system's components (design-system/components, owned by product), as React. Each renders
 * his markup and classes exactly, so his stylesheet (src/design/system.css) draws it. Screens are built only from
 * these; anything a screen needs that is not here is proposed to product first (decision 63).
 */
import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import type { StatusKind } from '../status/status';

const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

/** The root of any part drawn in the design system's type. */
export const System = ({ children, className }: { children: ReactNode; className?: string }) => <div className={join('oc', className)}>{children}</div>;

export const Icon = ({ icon: Glyph }: { icon: LucideIcon }) => <Glyph className="oc-ic" aria-hidden="true" />;

/* Button: one primary per view. Label verb-first; an icon may come before it. */
export const Button = ({ primary = false, icon, children, className, type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean; icon?: LucideIcon }) => (
  <button type={type} className={join('oc-btn', primary && 'oc-btn--primary', className)} {...rest}>{icon && <Icon icon={icon} />}{children}</button>
);

/* Badge: a status in words, with a dot. */
export const Badge = ({ kind, children }: { kind: StatusKind; children: ReactNode }) => <span className={`oc-badge oc-badge--${kind}`}>{children}</span>;

/* Chips: filters above a list; one core chip on at a time. */
export const Chips = ({ label, children }: { label: string; children: ReactNode }) => <div className="oc-chips" role="group" aria-label={label}>{children}</div>;
export const Chip = ({ on = false, view = false, children, onClick }: { on?: boolean; view?: boolean; children: ReactNode; onClick: () => void }) => (
  <button type="button" className={join('oc-chip', on && 'oc-chip--on', view && 'oc-chip--view')} aria-pressed={on} onClick={onClick}>{children}</button>
);

/* TextField: a visible label above, an error below that says how to fix it. */
export const TextField = ({ label, required = false, error, id, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) => {
  const own = useId();
  const field = id ?? own;
  return (
    <div className="oc-field">
      <label htmlFor={field}>{label}{required && <> <span className="req">*</span></>}</label>
      <input id={field} className="oc-input" required={required} aria-invalid={error ? true : undefined} aria-describedby={error ? `${field}-error` : undefined} {...rest} />
      {error && <p id={`${field}-error`} className="oc-error">{error}</p>}
    </div>
  );
};

/* Search: filled, with the icon inside. Its label is for screen readers; the placeholder is an example. */
export const SearchField = ({ label, icon, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; icon: LucideIcon }) => (
  <div className="oc-search"><Icon icon={icon} /><input className="oc-input" type="search" aria-label={label} {...rest} /></div>
);

/* Switch: one setting, with what "on" does. Changing it in a record does not save by itself. */
export const Switch = ({ label, about, on, onChange }: { label: string; about?: string; on: boolean; onChange: (on: boolean) => void }) => (
  <div className="oc-setting">
    <span>{label}{about && <small>{about}</small>}</span>
    <button type="button" className="oc-switch" aria-pressed={on} aria-label={label} onClick={() => onChange(!on)} />
  </div>
);

export const Card = ({ children, className, label }: { children: ReactNode; className?: string; label?: string }) => <section className={join('oc-card', className)} aria-label={label}>{children}</section>;

/* Table: a two-line first column, status second; rows open with a click or Enter. */
export const Table = ({ label, head, children }: { label: string; head: readonly ReactNode[]; children: ReactNode }) => (
  <table className="oc-table" aria-label={label}>
    <thead><tr>{head.map((cell, index) => <th key={index} scope="col">{cell}</th>)}</tr></thead>
    <tbody>{children}</tbody>
  </table>
);
export const Row = ({ selected = false, onOpen, children }: { selected?: boolean; onOpen?: () => void; children: ReactNode }) => (
  <tr className={join(onOpen && 'oc-row', selected && 'oc-row--selected')} tabIndex={onOpen ? 0 : undefined} aria-selected={onOpen ? selected : undefined}
    onClick={onOpen} onKeyDown={onOpen ? (event: KeyboardEvent) => { if (event.key === 'Enter') onOpen(); } : undefined}>
    {children}
  </tr>
);
export const Primary = ({ code, name, sub }: { code?: string; name: ReactNode; sub?: ReactNode }) => (
  <>{code && <div className="oc-code">{code}</div>}<div style={{ fontWeight: 500 }}>{name}</div>{sub && <div className="oc-sub">{sub}</div>}</>
);
export const Progress = ({ value, max }: { value: number; max: number }) => (
  <span className="oc-progress">
    <span className="oc-progress__track" role="img" aria-label={`${value} of ${max}`}><span className="oc-progress__fill" style={{ width: `${max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0}%` }} /></span>
    <span className="oc-progress__label" aria-hidden="true">{value}/{max}</span>
  </span>
);
/* Recent runs as small bars, oldest to newest, a failed run in the alert colour. From the Automation page of the
   clickthrough; not yet in design-system/components (decision 67). */
export const Runs = ({ runs }: { runs: readonly { failed: boolean; when: string }[] }) => runs.length === 0 ? null : (
  <span className="oc-runs" role="img" aria-label={`Last ${runs.length} ${runs.length === 1 ? 'run' : 'runs'}, oldest first: ${runs.map(run => run.failed ? 'failed' : 'ran').join(', ')}`}>
    {runs.map((run, index) => <i key={index} className={run.failed ? 'oc-runs__bar oc-runs__bar--failed' : 'oc-runs__bar'} title={run.when} />)}
  </span>
);
/* A session in a week column: time, then the class, then room and tutor. From the Timetable page of the clickthrough;
   not yet in design-system/components (decision 68). */
export const SessionCard = ({ time, name, place, selected = false, gap = false, onOpen }: { time: string; name: ReactNode; place: ReactNode; selected?: boolean; gap?: boolean; onOpen: () => void }) => (
  <button type="button" className={join('oc-ses', selected && 'oc-ses--selected', gap && 'oc-ses--gap')} aria-pressed={selected} onClick={onOpen}>
    <b>{time}</b>{name}<span>{place}</span>
  </button>
);
export const Bulk = ({ children }: { children: ReactNode }) => <div className="oc-bulk" role="toolbar">{children}</div>;

/* Stat tiles: exactly three numbers that answer "is this record OK?". */
export const Stats = ({ items }: { items: readonly [{ value: ReactNode; label: string }, { value: ReactNode; label: string }, { value: ReactNode; label: string }] }) => (
  <dl className="oc-stats">{items.map(item => <div key={item.label} className="oc-stat"><dt className="visually-hidden">{item.label}</dt><dd style={{ margin: 0 }}><b>{item.value}</b><span aria-hidden="true">{item.label}</span></dd></div>)}</dl>
);

/* Record panel: head, tabs, then sections in a fixed order; the unsaved bar appears once anything changes. */
export interface PanelTab { key: string; title: string }
export const Panel = ({ code, title, badges, tabs, tab, onTab, unsaved, children }: {
  code?: string; title: string; badges?: ReactNode; tabs?: readonly PanelTab[]; tab?: string; onTab?: (key: string) => void; unsaved?: ReactNode; children: ReactNode;
}) => {
  const id = useId();
  return (
    <section className="oc-card oc-panel" aria-labelledby={`${id}-title`}>
      <div className="oc-panel__head">
        {code && <div className="oc-code">{code}</div>}
        <h2 id={`${id}-title`}>{title}</h2>
        {badges}
      </div>
      {tabs && tabs.length > 0 && (
        <div className="oc-tabs" role="tablist" aria-label={`${title}, sections`}>
          {tabs.map(item => <button key={item.key} type="button" role="tab" className="oc-tab" aria-selected={tab === item.key} onClick={() => onTab?.(item.key)}>{item.title}</button>)}
        </div>
      )}
      <div role={tabs && tabs.length > 0 ? 'tabpanel' : undefined}>{children}</div>
      {unsaved && <div className="oc-unsaved" role="status">{unsaved}</div>}
    </section>
  );
};
export const Section = ({ title, children }: { title?: string; children: ReactNode }) => <section className="oc-section">{title && <h3>{title}</h3>}{children}</section>;
export const More = ({ hidden, onClick }: { hidden: number; onClick: () => void }) => (
  <button type="button" className="oc-more" onClick={onClick}>{hidden} more {hidden === 1 ? 'field' : 'fields'}, empty</button>
);

/* Sidebar: groups by job, the current page marked, counts of problems in flame. */
export const Nav = ({ label, children }: { label: string; children: ReactNode }) => <nav className="oc-nav" aria-label={label}>{children}</nav>;
export const NavGroup = ({ title, children }: { title: string; children: ReactNode }) => {
  const id = useId();
  return <div role="group" aria-labelledby={id}><div id={id} className="oc-nav__group">{title}</div>{children}</div>;
};
export const NavItem = ({ to, icon, count, end = false, children }: { to: string; icon?: LucideIcon; count?: string; end?: boolean; children: ReactNode }) => (
  <NavLink to={to} end={end} className="oc-nav__item">
    {icon && <Icon icon={icon} />}<span>{children}</span>{count && <span className="oc-nav__count" aria-label={`${count} to look at`}>{count}</span>}
  </NavLink>
);

/* Toast: one sentence, past tense, announced. Never an error. */
export const Toast = ({ children, action }: { children: ReactNode; action?: { label: string; onClick: () => void } }) => (
  <div className="oc-toast" role="status">{children}{action && <button type="button" onClick={action.onClick}>{action.label}</button>}</div>
);

/* Stepper: the front desk's progress; done steps stay clickable, future ones wait for their inputs. */
export interface Step { key: string; title: string; done?: boolean; disabled?: boolean }
export const Stepper = ({ label, steps, current, onStep }: { label: string; steps: readonly Step[]; current: string; onStep: (key: string) => void }) => (
  <nav aria-label={label}>
    <ol className="oc-stepper">
      {steps.map((step, index) => (
        <li key={step.key}>
          <button type="button" className={join('oc-step', step.done && 'oc-step--done')} aria-current={current === step.key ? 'step' : undefined} disabled={step.disabled} onClick={() => onStep(step.key)}>
            <b aria-hidden="true">{step.done ? '✓' : index + 1}</b>{step.title}
          </button>
        </li>
      ))}
    </ol>
  </nav>
);
