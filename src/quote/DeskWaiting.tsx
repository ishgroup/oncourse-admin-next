import { useState } from 'react';
import { apiRequest } from '../api/http';
import { newWaitingBody } from '../records/AddToWaitingList';
import { failureStep, type SaveStep } from '../save/save';
import { useMayChange } from '../save/useMayChange';
import { FullLink } from '../shell/FullLink';
import type { QuoteClass, QuotePerson } from './api';
import { waitingOffer } from './deskRules';

/**
 * A full class at the front desk. The desk does not enrol into it; where the course keeps a waiting list it offers
 * one entry instead. This saves, through the same service the course page uses. The server refuses a second entry
 * for the same person and course, and its reason is shown. When no answer comes, it does not try again.
 */
export const DeskWaiting = ({ item, people, onClose }: { item: QuoteClass; people: readonly QuotePerson[]; onClose: () => void }) => {
  const may = useMayChange('/list/entity/waitingList', 'POST');
  const [step, setStep] = useState<SaveStep>({ at: 'idle' });
  const offer = waitingOffer(item, people);
  const busy = step.at === 'saving';
  const add = () => {
    if (!offer.offer || busy) return;
    setStep({ at: 'saving' });
    apiRequest<void>('/list/entity/waitingList', { method: 'POST', body: newWaitingBody(offer.courseId, offer.contactId, offer.places, ''), noAnswer: true }).then(
      () => setStep({ at: 'saved' }),
      (error: unknown) => setStep(failureStep(error, 'adding to waiting lists'))
    );
  };
  return (
    <div className="desk-waiting" role="group" aria-label={`${item.name} is full`}>
      <p><strong>{item.name} is full.</strong> <span className="quiet">{item.code}</span> It cannot be enrolled into here.</p>
      {step.at === 'saved' && offer.offer && <p className="saved-note" role="status">Added. {offer.name} is on the waiting list for {item.name}{offer.places > 1 ? `, for ${offer.places} places` : ''}.</p>}
      {step.at === 'unknown' && (
        <p className="banner" role="alert">onCourse did not answer, so it is not known whether {offer.offer ? offer.name : 'the person'} was added. Check {item.courseId !== null ? <FullLink to={`/list/courses/${item.courseId}`}>the course's waiting list</FullLink> : 'the course\'s waiting list'} before adding them again.</p>
      )}
      {step.at === 'refused' && <p className="banner" role="alert">Nothing was saved. {step.reason}</p>}
      {step.at !== 'saved' && step.at !== 'unknown' && (
        !offer.offer ? <p className="muted">{offer.why}</p>
          : !may ? <p className="muted">Your role does not include adding to waiting lists.</p>
            : <p>{offer.name} can go on the waiting list{offer.places > 1 ? `, for ${offer.places} places` : ''}. Nothing is charged.</p>
      )}
      <p className="desk-actions">
        {step.at !== 'saved' && step.at !== 'unknown' && offer.offer && may && <button type="button" className="oc-btn oc-btn--primary" disabled={busy} onClick={add}>{busy ? 'Adding…' : 'Add to the waiting list'}</button>}
        <button type="button" className="oc-btn" disabled={busy} onClick={onClose}>{step.at === 'saved' ? 'Choose another class' : 'Close'}</button>
      </p>
    </div>
  );
};
