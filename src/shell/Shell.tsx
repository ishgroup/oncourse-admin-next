import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { AREAS } from '../registry';
import { useSession } from '../session/SessionContext';
import { CommandPalette } from './CommandPalette';

const isEditing = (target: EventTarget | null) =>
  target instanceof HTMLElement
  && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

export const Shell = ({ children }: { children: ReactNode }) => {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { state } = useSession();
  const userName = state.status === 'signed-in' ? `${state.user.firstName} ${state.user.lastName}`.trim() || state.user.login : '';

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
        <div className="brand">onCourse</div>
        <button type="button" className="search-button" onClick={() => setPaletteOpen(true)}>
          <span>Search</span>
          <span className="kbd">Ctrl K</span>
        </button>
        <NavLink className="nav-link" to="/" end>Today</NavLink>
        <hr className="nav-rule" />
        {AREAS.map(area => (
          <NavLink key={area.key} className="nav-link" to={`/area/${area.key}`}>{area.title}</NavLink>
        ))}
        <hr className="nav-rule" />
        <NavLink className="nav-link" to="/areas">All areas</NavLink>
        <a className="nav-link" href="/">Existing onCourse</a>
        {userName && <p className="signed-in-as">Signed in as <strong>{userName}</strong></p>}
      </nav>
      <main className="main">{children}</main>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
