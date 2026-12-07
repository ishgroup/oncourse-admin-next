import { Link } from 'react-router-dom';
import { getClass } from '../api/classes';
import { formatMoney } from '../lists/rules';
import { useLinkState } from '../shell/origin';
import { FillStrip } from './FillStrip';
import { classCode, classPlaces, classStanding } from './classRules';
import { Fact, Standing, usePart, When } from './kit';

/**
 * A class read in place, unfolded under its row in another record's list: enough to answer "which class is
 * this and how is it going" without leaving the page you are on. The full class is one link away, and that
 * link says where it was followed from.
 */
export const ClassPeek = ({ id }: { id: string }) => {
  const part = usePart(signal => getClass(id, signal), `peek-class:${id}`);
  const state = useLinkState();
  if (part.status === 'loading') return <p className="muted" role="status">Loading…</p>;
  if (part.status === 'failed') return <p className="muted">This class could not be loaded. The rest of the page is unaffected.</p>;
  const value = part.value;
  const places = classPlaces(value);
  return (
    <div className="peek" data-area="programs" role="group" aria-label={`${value.courseName} ${classCode(value)}`}>
      <div className="peek-head">
        <strong>{value.courseName}</strong> <span className="quiet">{classCode(value)}</span>
        <Standing items={[...classStanding(value), ...(places.note ? [{ label: places.note.text, tone: places.note.tone }] : [])]} />
      </div>
      <dl className="facts peek-facts">
        <Fact label="Places"><span className="fill-cell"><FillStrip enrolled={places.enrolled} maximum={places.maximum} minimum={places.minimum} cancelled={value.isCancelled} /><span className="fill-figure">{places.enrolled}{places.maximum === null ? ' enrolled' : ` of ${places.maximum}`}</span></span></Fact>
        <Fact label="Starts"><When value={value.startDateTime} /></Fact>
        <Fact label="Ends"><When value={value.endDateTime} /></Fact>
        <Fact label="Fee, before GST">{value.feeExcludeGST === null ? null : formatMoney(value.feeExcludeGST)}</Fact>
        <Fact label="Delivery">{value.deliveryMode}</Fact>
        <Fact label="Funding">{value.fundingSource}</Fact>
      </dl>
      <p><Link to={`/list/classes/${id}`} state={state}>Open the full class in Programs</Link></p>
    </div>
  );
};
