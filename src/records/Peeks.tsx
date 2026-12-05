import { Link } from 'react-router-dom';
import { getCertificate, getOutcome } from '../api/records';
import { useLinkState } from '../shell/origin';
import { Day, Fact, Standing, usePart } from './kit';
import { certificateStanding, certificateTitle, outcomeStanding, outcomeTitle } from './recordRules';

const Waiting = ({ status, noun }: { status: 'loading' | 'failed'; noun: string }) =>
  status === 'loading' ? <p className="muted" role="status">Loading…</p> : <p className="muted">This {noun} could not be loaded. The rest of the page is unaffected.</p>;

/** An outcome read in place, under its row: the result, its dates and how attendance stands. */
export const OutcomePeek = ({ id }: { id: string }) => {
  const part = usePart(signal => getOutcome(id, signal), `peek-outcome:${id}`);
  const state = useLinkState();
  if (part.status !== 'ready') return <Waiting status={part.status} noun="outcome" />;
  const value = part.value;
  const progress = value.progression;
  return (
    <div className="peek" data-area="delivery" role="group" aria-label={outcomeTitle(value)}>
      <div className="peek-head">
        <strong>{outcomeTitle(value)}</strong>
        <Standing items={[outcomeStanding(value), ...(value.isPriorLearning ? [{ label: 'Prior learning', tone: 'neutral' }] : []), ...(value.hasCertificate ? [{ label: 'On a certificate', tone: 'success' }] : [])]} />
      </div>
      <dl className="facts peek-facts">
        <Fact label="Starts"><Day value={value.startDate} /></Fact>
        <Fact label="Ends"><Day value={value.endDate} /></Fact>
        <Fact label="Delivery">{value.deliveryMode}</Fact>
        <Fact label="Reportable hours">{value.reportableHours}</Fact>
        {progress && <Fact label="Attendance">{progress.attended} attended, {progress.absent} absent, {progress.futureTimetable} to come</Fact>}
      </dl>
      <p><Link to={`/list/outcomes/${id}`} state={state}>Open the full outcome in Delivery</Link></p>
    </div>
  );
};

/** A certificate read in place, under its row: what it is and where it stands. */
export const CertificatePeek = ({ id }: { id: string }) => {
  const part = usePart(signal => getCertificate(id, signal), `peek-certificate:${id}`);
  const state = useLinkState();
  if (part.status !== 'ready') return <Waiting status={part.status} noun="certificate" />;
  const value = part.value;
  return (
    <div className="peek" data-area="delivery" role="group" aria-label={`Certificate ${value.number ?? id}`}>
      <div className="peek-head">
        <strong>{certificateTitle(value)}</strong>
        <Standing items={[certificateStanding(value)]} />
      </div>
      <dl className="facts peek-facts">
        <Fact label="Certificate number">{value.number}</Fact>
        <Fact label="Awarded"><Day value={value.awardedOn} /></Fact>
        <Fact label="Printed"><Day value={value.printedOn} /></Fact>
        <Fact label="Units">{value.outcomes.length}</Fact>
      </dl>
      <p><Link to={`/list/certificates/${id}`} state={state}>Open the full certificate in Delivery</Link></p>
    </div>
  );
};
