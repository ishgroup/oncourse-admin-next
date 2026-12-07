import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { areaNumber, AREAS, FUNCTIONS } from '../registry';
import { useSession } from '../session/SessionContext';
import { CommandPalette } from './CommandPalette';

/** The lists a front-line role is shown directly in its menu. */
import { useView, ViewBar } from '../views/ViewContext';
import { BUILD, buildLines } from './build';

const label = buildLines(BUILD);

const DESK_LISTS = ['contacts', 'classes', 'enrolments'] as const;

const isEditing = (target: EventTarget | null) =>
  target instanceof HTMLElement
  && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

export const Shell = ({ children }: { children: ReactNode }) => {
  const [paletteOpen, setPaletteOpen] = useState(false);
  // On a phone the menu folds away so the page comes first. On a wide screen it is always open.
  const [menuOpen, setMenuOpen] = useState(false);
  const { state, canOpen, canEnrol, deskFirst, leave } = useSession();
  const { view } = useView();
  const [leaving, setLeaving] = useState<'no' | 'going' | 'failed'>('no');
  const signOutNow = () => { setLeaving('going'); void leave().then(left => setLeaving(left ? 'no' : 'failed')); };
  const { pathname } = useLocation();
  // The area you are in, whether on its own page or on one of its lists.
  const [, section, key] = pathname.split('/');
  // Screens that are not lists still belong to an area, and the menu says which.
  const OWN: Readonly<Record<string, string>> = { timetable: 'delivery', scheduled: 'setup', roll: 'delivery', people: 'people', rollover: 'programs', users: 'setup', desk: 'enrolments', quote: 'enrolments' };
  const currentArea = section === 'area' ? key : section === 'list' || section === 'reference' ? FUNCTIONS.find(entry => entry.key === key)?.area : OWN[section ?? ''];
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
          <div className="brand">onCourse</div>
          <button type="button" className="menu-button" aria-expanded={menuOpen} aria-controls="main-menu" onClick={() => setMenuOpen(open => !open)}>
            {menuOpen ? 'Close menu' : 'Menu'}
          </button>
        </div>
        <button type="button" className="search-button" onClick={() => setPaletteOpen(true)}>
          <span>Find anything</span>
          <span className="kbd">Ctrl K</span>
        </button>
        <div className="nav-items" id="main-menu" data-open={menuOpen}>
        {deskFirst ? (
          <>
            {/* A front-line role: the desk first, then the three lists the desk leads to. Everything else is under All areas. */}
            <NavLink className="nav-link" to="/desk">Front desk</NavLink>
            <NavLink className="nav-link" to="/" end state={{ today: true }}>Today</NavLink>
            <hr className="nav-rule" />
            {DESK_LISTS.map(key => FUNCTIONS.find(entry => entry.key === key)).filter(entry => entry !== undefined && canOpen(entry)).map(entry => entry && (
              <NavLink key={entry.key} className="nav-link" to={`/list/${entry.key}`}>{entry.title}</NavLink>
            ))}
          </>
        ) : (
          <>
            <NavLink className="nav-link" to="/" end>Today</NavLink>
            {canEnrol !== false && <NavLink className="nav-link" to="/desk">Front desk</NavLink>}
            <hr className="nav-rule" />
            {(view.areas ? view.areas.flatMap(key => AREAS.find(area => area.key === key) ?? []) : AREAS).map(area => (
              <Link
                key={area.key}
                className="nav-link"
                to={`/area/${area.key}`}
                data-area={area.key}
                data-number={areaNumber(area.key)}
                aria-current={currentArea === area.key ? (section === 'area' ? 'page' : 'true') : undefined}
              >
                {area.title}
              </Link>
            ))}
          </>
        )}
        <hr className="nav-rule" />
        <NavLink className="nav-link" to="/areas">All areas</NavLink>
        <a className="nav-link" href="/">Existing onCourse</a>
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
      {/* On Today the background takes the colour of the chosen view, so the page and its pill read as one. */}
      <main className="main" data-colour={!deskFirst && pathname === '/' && view.colour ? view.colour : undefined}>{!deskFirst && <ViewBar />}{children}</main>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
