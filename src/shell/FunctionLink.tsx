import { Link } from 'react-router-dom';
import { listForFunction } from '../lists/definitions';
import { isExternal, type FunctionEntry } from '../registry';

/**
 * Opens a function. Where its list has been rebuilt here, it opens that; the list page
 * itself links to the existing screen. Everything else opens the existing onCourse screen.
 */
export const FunctionLink = ({ entry }: { entry: FunctionEntry }) => {
  const list = listForFunction(entry.key);
  if (list) {
    return (
      <Link className="function-link" to={`/list/${list.key}`}>
        <span>{entry.title}</span>
        <span className="pill pill-new">New list</span>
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
