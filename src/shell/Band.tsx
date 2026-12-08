import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LISTS } from '../lists/definitions';
import { FUNCTIONS, type Area } from '../registry';
import { useSession } from '../session/SessionContext';
import { addressHere } from './here';
import { useCameFrom } from './origin';

interface Props {
  area: Area;
  title: string;
  /** Key of the list being shown, if any, so its tab is marked. */
  currentList?: string;
  /** For a single record: the list it belongs to, shown as a link in the "you are here" line. */
  within?: { title: string; to: string };
  action?: ReactNode;
  /** Show the area's places as tabs. Only the area's own page does; elsewhere the menu takes you there. */
  places?: boolean;
}

/**
 * The header of every page inside an area: its title and actions, the record's list when it is one, and on the
 * area's own page the places in that area as tabs. Where you are is said in the top bar.
 */
export const Band = ({ area, title, currentList, within, action, places = false }: Props) => {
  const { canOpen } = useSession();
  const cameFrom = useCameFrom();
  const lists = LISTS.filter(list => FUNCTIONS.some(entry => entry.key === list.key && entry.area === area.key && canOpen(entry)));
  // The other screens of this area that run here follow its lists in the row of tabs.
  const references = FUNCTIONS.filter(entry => entry.area === area.key && canOpen(entry) && !lists.some(list => list.key === entry.key) && addressHere(entry.key));
  // The tabs stay on one row and scroll sideways when there are many, so the open one is brought into view.
  const tabs = useRef<HTMLElement>(null);
  useEffect(() => {
    tabs.current?.querySelector<HTMLElement>('[aria-current]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [currentList, area.key]);
  return (
    <header className="band" data-area={area.key}>
      <div className="band-top">
        <div className="band-title">
          {within && <p className="location"><Link to={within.to}>{within.title}</Link></p>}
          <h1>{title}</h1>
        </div>
        {action}
      </div>
      {within && cameFrom && (
        <p className="came-from">
          You came here from <Link to={cameFrom.to}>{cameFrom.title}</Link>. <Link className="came-from-back" to={cameFrom.to}>Go back</Link>
        </p>
      )}
      {/* The area's other places, as tabs, only on the area's own page: lists and records are reached from the menu. */}
      {places && <nav className="band-tabs" ref={tabs} aria-label={`In ${area.title}`}>
        <Link className="band-tab" to={`/area/${area.key}`} aria-current={currentList ? undefined : 'page'}>All of {area.title}</Link>
        {lists.map(list => (
          <Link key={list.key} className="band-tab" to={`/list/${list.key}`} aria-current={list.key === currentList ? 'page' : undefined}>{list.title}</Link>
        ))}
        {references.map(entry => (
          <Link key={entry.key} className="band-tab" to={addressHere(entry.key) ?? '/areas'} aria-current={entry.key === currentList ? 'page' : undefined}>{entry.title}</Link>
        ))}
      </nav>}
    </header>
  );
};
