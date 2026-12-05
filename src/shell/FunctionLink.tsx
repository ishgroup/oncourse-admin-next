import { Link } from 'react-router-dom';
import { listForFunction } from '../lists/definitions';
import { addressHere } from './here';
import { isExternal, type FunctionEntry } from '../registry';

/**
 * Opens a function. Where its list has been rebuilt here, it opens that; the list page
 * itself links to the existing screen. Everything else opens the existing onCourse screen.
 */
export const FunctionLink = ({ entry }: { entry: FunctionEntry }) => {
  const here = addressHere(entry.key);
  if (here) {
    return (
      <Link className="function-link" to={here}>
        <span>{entry.title}</span>
        <span className="pill pill-new">{listForFunction(entry.key) ? 'New list' : 'New screen'}</span>
      </Link>
    );
  }
  const external = isExternal(entry.legacyPath);
  return (
    <a
      className="function-link"
      href={entry.legacyPath}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      <span>{entry.title}</span>
      <span className="pill">{external ? 'Opens ish website' : 'Existing screen'}</span>
    </a>
  );
};
