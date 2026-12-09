import { useEffect, useId, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { addressHere } from './here';
import { areaByKey, isExternal, searchFunctions } from '../registry';
import { FUNCTIONS } from '../registry';
import { useLater, worthSearching } from '../lists/useLater';
import { useSession } from '../session/SessionContext';
import { findRecords, homeFor, searchScope, type FoundRecord } from './findRecords';

interface Props {
  open: boolean;
  onClose: () => void;
}

/**
 * Search from the top bar: records (people, courses, classes, an invoice by its number) as you type, and every
 * screen by name. A record opens its page here. A screen with a list here opens that list; the rest open their existing screen.
 */
export const CommandPalette = ({ open, onClose }: Props) => {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocusTo = useRef<Element | null>(null);
  const listId = useId();
  const { canOpen } = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const home = homeFor(pathname);
  const screens = searchFunctions(query).filter(canOpen).slice(0, 8);
  const settled = useLater(query);
  const [records, setRecords] = useState<{ for: string; items: FoundRecord[] }>({ for: '', items: [] });
  const [looking, setLooking] = useState(false);
  useEffect(() => {
    if (!open || !worthSearching(settled)) { setRecords({ for: '', items: [] }); setLooking(false); return; }
    const controller = new AbortController();
    setLooking(true);
    const may = (functionKey: string) => { const entry = FUNCTIONS.find(item => item.key === functionKey); return entry !== undefined && canOpen(entry); };
    findRecords(settled, may, controller.signal, home).then(items => { if (!controller.signal.aborted) { setRecords({ for: settled, items }); setLooking(false); } }, () => { if (!controller.signal.aborted) setLooking(false); });
    return () => controller.abort();
  }, [open, settled, canOpen, home]);
  // Records found for an earlier wording are not shown against a newer one.
  const found = worthSearching(query) && records.for.trim() === query.trim() ? records.items : [];
  const total = found.length + screens.length;

  useEffect(() => {
    if (!open) return;
    returnFocusTo.current = document.activeElement;
    setQuery('');
    setActive(0);
    inputRef.current?.focus();
    return () => {
      if (returnFocusTo.current instanceof HTMLElement) returnFocusTo.current.focus();
    };
  }, [open]);

  if (!open) return null;

  const go = (index: number) => {
    const record = found[index];
    if (record) { navigate(record.to); onClose(); return; }
    const entry = screens[index - found.length];
    if (!entry) return;
    const here = addressHere(entry.key);
    if (here) navigate(here);
    else if (isExternal(entry.legacyPath)) window.open(entry.legacyPath, '_blank', 'noopener,noreferrer');
    else window.location.assign(entry.legacyPath);
    onClose();
  };

  return (
    <div className="palette-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search">
        <input
          ref={inputRef}
          value={query}
          placeholder="Search people, courses, classes, or a screen by name"
          role="combobox"
          aria-expanded={total > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          onChange={event => { setQuery(event.target.value); setActive(0); }}
          onKeyDown={event => {
            if (event.key === 'Escape') { event.preventDefault(); onClose(); }
            else if (event.key === 'ArrowDown') { event.preventDefault(); setActive(value => Math.min(value + 1, total - 1)); }
            else if (event.key === 'ArrowUp') { event.preventDefault(); setActive(value => Math.max(value - 1, 0)); }
            else if (event.key === 'Enter') { event.preventDefault(); go(active); }
          }}
        />
        {!query.trim() && <p className="palette-empty">{searchScope(pathname)}</p>}
        {looking && found.length === 0 && <p className="palette-empty" role="status">Searching records…</p>}
        {query.trim() && total === 0 && !looking && settled.trim() === query.trim() && <p className="palette-empty">Nothing matches “{query.trim()}”.{!worthSearching(query) && ' Type at least two letters to search records.'}</p>}
        <ul id={listId} role="listbox">
          {found.map((record, index) => (
            <li key={record.key} role="option" aria-selected={index === active}>
              <a href={record.to} data-active={index === active} onMouseEnter={() => setActive(index)} onClick={event => { event.preventDefault(); go(index); }}>
                <span>{record.title}</span>
                <span className="muted">{record.kind}</span>
              </a>
            </li>
          ))}
          {screens.map((entry, at) => { const index = at + found.length; return (
            <li key={entry.key} role="option" aria-selected={index === active}>
              <a
                href={entry.legacyPath}
                data-active={index === active}
                onMouseEnter={() => setActive(index)}
                onClick={event => { event.preventDefault(); go(index); }}
              >
                <span>{entry.title}</span>
                <span className="muted">Screen · {areaByKey(entry.area)?.title ?? 'Help'}</span>
              </a>
            </li>
          ); })}
        </ul>
      </div>
    </div>
  );
};
