import { isExternal, type FunctionEntry } from '../registry';

/**
 * Opens a function. Nothing has been rebuilt in this client yet, so every
 * function opens the existing onCourse screen on the same address.
 */
export const FunctionLink = ({ entry, detail }: { entry: FunctionEntry; detail?: string }) => {
  const external = isExternal(entry.legacyPath);
  return (
    <a
      className="function-link"
      href={entry.legacyPath}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      <span>{entry.title}</span>
      <span className="pill">{detail ?? (external ? 'Opens ish website' : 'Existing screen')}</span>
    </a>
  );
};
