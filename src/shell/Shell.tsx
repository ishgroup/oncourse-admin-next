import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { getList } from '../api/list';
import { getRecentScripts } from '../automation/ScriptsGlance';
import { attention } from '../pages/todayRules';
import { usePart } from '../records/kit';
import { FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { ArrowLeft, Award, Calendar, ClipboardCheck, CreditCard, ExternalLink, FileText, GraduationCap, LayoutGrid, LayoutList, Megaphone, Monitor, Search, ShoppingCart, UserRound, Users, Zap, type LucideIcon } from 'lucide-react';
import { CommandPalette } from './CommandPalette';
import { BUILD, buildLines } from './build';
import { countLabel, railFor, trailFor, type RailItem } from './rail';

/** One icon per menu item, as in the design system's side menu. Decorative: the words say what each is. */
const ICONS: Record<string, LucideIcon> = { courses: GraduationCap, classes: Monitor, timetable: Calendar, desk: UserRound, contacts: Users, enrolments: ShoppingCart, outcomes: ClipboardCheck, certificates: Award, invoices: FileText, payments: CreditCard, marketing: Megaphone, automation: Zap };

const label = buildLines(BUILD);

/** The counts beside menu items: the same questions Today asks, one small request each. A role that may not ask is shown no count. */
const useCounts = (may: (functionKey: string) => boolean): Partial<Record<NonNullable<RailItem['count']>, number>> => {
  const overdue = attention(new Date()).find(item => item.key === 'overdue');
  const invoices = usePart(signal => overdue && may('invoices') ? getList({ entity: overdue.entity, filter: overdue.filter, pageSize: 1, offset: 0 }, signal).then(answer => answer.filteredCount ?? 0) : Promise.resolve(0), 'rail:overdue');
  const scripts = usePart(signal => may('automation') ? getRecentScripts(signal).then(list => list.filter(script => script.failed).length) : Promise.resolve(0), 'rail:scripts');
  return {
    'overdue-invoices': invoices.status === 'ready' ? invoices.value : undefined,
    'failing-scripts': scripts.status === 'ready' ? scripts.value : undefined
  };
};

const isEditing = (target: EventTarget | null) =>
  target instanceof HTMLElement
  && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

export const Shell = ({ children }: { children: ReactNode }) => {
  const [paletteOpen, setPaletteOpen] = useState(false);
  // On a phone the menu folds away so the page comes first. On a wide screen it is always open.
  const [menuOpen, setMenuOpen] = useState(false);
  const { state, canOpen, canEnrol, deskFirst, leave } = useSession();
  const may = (functionKey: string) => { const entry = FUNCTIONS.find(item => item.key === functionKey); return entry !== undefined && canOpen(entry); };
  const counts = useCounts(may);
  const [leaving, setLeaving] = useState<'no' | 'going' | 'failed'>('no');
  const signOutNow = () => { setLeaving('going'); void leave().then(left => setLeaving(left ? 'no' : 'failed')); };
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  // The first screen opened has nothing behind it in this client, so Back is only offered after moving on from it.
  const cameFromHere = key !== 'default';
  const trail = trailFor(pathname);
  const arrivedBy = useNavigationType();
  // A new screen starts at its top. Going back leaves the scroll where the browser puts it.
  useEffect(() => { if (arrivedBy !== 'POP' && typeof window.scrollTo === 'function') { try { window.scrollTo(0, 0); } catch { /* not available here */ } } }, [pathname, arrivedBy]);
  const userName = state.status === 'signed-in' ? `${state.user.firstName} ${state.user.lastName}`.trim() : '';

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const shortcut = (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k';
      // Leave the keys alone while someone is typing in a form field.
      if (!shortcut || (isEditing(event.target) && !paletteOpen)) return;
      event.preventDefault();
      setPaletteOpen(value => !value);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen]);

  return (
    <div className="shell">
      <nav className="sidebar" aria-label="Main">
        <div className="sidebar-top">
          <div className="brand"><span className="brand-mark" aria-hidden="true">ish</span>onCourse</div>
          <button type="button" className="menu-button" aria-expanded={menuOpen} aria-controls="main-menu" onClick={() => setMenuOpen(open => !open)}>
            {menuOpen ? 'Close menu' : 'Menu'}
          </button>
        </div>
        <div className="nav-items" id="main-menu" data-open={menuOpen}>
        <NavLink className="nav-link" to="/" end state={deskFirst ? { today: true } : undefined}><span className="nav-label"><LayoutGrid aria-hidden="true" size={18} />Dashboard</span></NavLink>
        {railFor(may, canEnrol !== false).map(group => (
          <div key={group.title} className="nav-group" role="group" aria-labelledby={`nav-${group.title}`}>
            <p className="nav-group-title" id={`nav-${group.title}`}>{group.title}</p>
            {group.items.map(item => {
              const count = item.count ? countLabel(counts[item.count]) : undefined;
              return (
                <NavLink key={item.key} className="nav-link" to={item.to}>
                  <span className="nav-label">{(() => { const Icon = ICONS[item.key]; return Icon ? <Icon aria-hidden="true" size={18} /> : null; })()}{item.title}</span>
                  {count && <span className="nav-count" aria-label={`${count} to look at`}>{count}</span>}
                </NavLink>
              );
            })}
          </div>
        ))}
        <hr className="nav-rule" />
        <NavLink className="nav-link" to="/areas"><span className="nav-label"><LayoutList aria-hidden="true" size={18} />All areas</span></NavLink>
        <a className="nav-link" href="/"><span className="nav-label"><ExternalLink aria-hidden="true" size={18} />Existing onCourse</span></a>
        <p className="build-label" aria-label="This build" title={label.change}>
          <strong>{label.version}</strong>
          {label.by && <span>{label.by}</span>}
          {label.when && <span>{label.when}</span>}
        </p>
        {userName && <p className="signed-in-as">Signed in as <strong>{userName}</strong></p>}
        <button type="button" className="nav-link sign-out" disabled={leaving === 'going'} onClick={signOutNow}>{leaving === 'going' ? 'Signing out' : 'Sign out'}</button>
        {leaving === 'failed' && <p className="signed-in-as" role="alert">You are still signed in: onCourse could not be reached. Try again.</p>}
        </div>
      </nav>
      <div className="main-column">
        <header className="topbar">
          {cameFromHere && (
            <button type="button" className="back-button" onClick={() => navigate(-1)} aria-label="Back to the previous screen">
              <ArrowLeft aria-hidden="true" size={16} /><span>Back</span>
            </button>
          )}
          <nav className="crumb" aria-label="Where you are">
            <ol>
              {trail.map((step, index) => (
                <li key={`${index}/${step.title}`} aria-current={index === trail.length - 1 ? 'page' : undefined}>
                  {step.to ? <Link to={step.to}>{step.title}</Link> : step.title}
                </li>
              ))}
            </ol>
          </nav>
          <button type="button" className="search-button" onClick={() => setPaletteOpen(true)}>
            <Search aria-hidden="true" size={16} />
            <span>Search courses, classes, people, invoices…</span>
            <span className="kbd">Ctrl K</span>
          </button>
          {userName && <span className="avatar" title={userName} aria-hidden="true">{userName.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase()}</span>}
        </header>
        <main className="main">{children}</main>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
