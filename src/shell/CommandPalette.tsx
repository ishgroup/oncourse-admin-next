import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listForFunction } from '../lists/definitions';
import { areaByKey, isExternal, searchFunctions } from '../registry';
import { useSession } from '../session/SessionContext';

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Keyboard search across every function. A function with a list here opens that list; the rest open their existing screen. */
export const CommandPalette = ({ open, onClose }: Props) => {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocusTo = useRef<Element | null>(null);
  const listId = useId();
  const { canOpen } = useSession();
  const navigate = useNavigate();
  const results = searchFunctions(query).filter(canOpen).slice(0, 12);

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
    const entry = results[index];
    if (!entry) return;
    const list = listForFunction(entry.key);
    if (list) navigate(`/list/${list.key}`);
    else if (isExternal(entry.legacyPath)) window.open(entry.legacyPath, '_blank', 'noopener,noreferrer');
    else window.location.assign(entry.legacyPath);
    onClose();
  };

  return (
    <div className="palette-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search functions">
        <input
          ref={inputRef}
          value={query}
          placeholder="Search functions, for example invoices or timetable"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          onChange={event => { setQuery(event.target.value); setActive(0); }}
          onKeyDown={event => {
            if (event.key === 'Escape') { event.preventDefault(); onClose(); }
            else if (event.key === 'ArrowDown') { event.preventDefault(); setActive(value => Math.min(value + 1, results.length - 1)); }
            else if (event.key === 'ArrowUp') { event.preventDefault(); setActive(value => Math.max(value - 1, 0)); }
            else if (event.key === 'Enter') { event.preventDefault(); go(active); }
          }}
        />
        {query.trim() && results.length === 0 && <p className="palette-empty">No function matches “{query.trim()}”.</p>}
        <ul id={listId} role="listbox">
          {results.map((entry, index) => (
            <li key={entry.key} role="option" aria-selected={index === active}>
              <a
                href={entry.legacyPath}
                data-active={index === active}
                onMouseEnter={() => setActive(index)}
                onClick={event => { event.preventDefault(); go(index); }}
              >
                <span>{entry.title}</span>
                <span className="muted">{areaByKey(entry.area)?.title ?? 'Help'}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
