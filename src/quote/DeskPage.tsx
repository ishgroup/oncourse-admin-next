import { useEffect, useId, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/http';
import { formatMoney } from '../lists/rules';
import { RecordLink, When } from '../records/kit';
import { areaByKey } from '../registry';
import { useSession } from '../session/SessionContext';
import { Band } from '../shell/Band';
import { FullLink } from '../shell/FullLink';
import { DeskNewPerson } from './DeskNewPerson';
import { DeskPeople } from './DeskPeople';
import { DeskVouchers } from './DeskVouchers';
import { DeskWaiting } from './DeskWaiting';
import { deskPayments, recentPaymentUse, findClasses, lineKey, saveEnrolment, suggestClasses, type DeskPayment, type QuoteClass, type QuoteLine, type QuotePerson, type Saved } from './api';
import { DiscountChoice, Finder, useCart } from './QuotePage';
import { canOpenStage, cashChange, DESK_STAGES, firstStage, applyVouchers, byUse, classPrice, isCash, isFull, mainLabel, type DeskOutcome, type DeskVoucher, type DeskStage } from './deskRules';
import { placesLeft } from '../status/status';
import { Badge, Stepper, System } from '../ui';
import './desk.css';

type Methods = { status: 'loading' } | { status: 'ready'; items: DeskPayment[] } | { status: 'failed' };
type Step =
  | { at: 'building' }
  | { at: 'confirming' }
  | { at: 'saving' }
  | { at: 'done'; saved: Saved; summary: Summary }
  | { at: 'refused'; reasons: string[] }
  | { at: 'unknown' };

interface Logged { people: string[]; classes: string[]; total: number; paidBy: string | null; at: string }

/** Places left as a badge: Full is bad, three or fewer a warning. */
const Places = ({ left }: { left: number | null }) => { const shown = placesLeft(left); return shown ? <> <Badge kind={shown.kind}>{shown.label}</Badge></> : null; };

interface Summary { people: string[]; classes: string[]; total: number; paidBy: string | null; /** Money recorded by the way of paying. */ paid: number; /** Paid by gift voucher. */ byVoucher: number; emailStudents: boolean; emailInvoice: boolean }

const LATER = 'later';

/** "Ana Reyes", "Ana Reyes and Tom Hill", "Ana Reyes, Tom Hill and Mei Wong". */
const listed = (names: readonly string[]): string => names.length <= 1 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

interface Main { label: string; disabled: boolean; why?: string; onPress: () => void }

/**
 * What has been chosen so far, beside the steps, so the person at the desk never has to scroll back: who, each class
 * with its price and a way to take it out, the total, and the one button that moves the enrolment on.
 */
const DeskSummary = ({ people, classes, lines, discounted, total, covered, due, locked, main, onChangePeople, onRemoveClass }: {
  people: readonly QuotePerson[]; classes: readonly QuoteClass[]; lines: readonly QuoteLine[] | undefined; discounted: boolean;
  total: number | undefined; covered: number; due: number; locked: boolean; main: Main | undefined; onChangePeople: (() => void) | undefined; onRemoveClass: (id: number) => void;
}) => {
  const listedTotal = classes.reduce((sum, item) => sum + Math.round((classPrice(item, people.length, undefined) ?? 0) * 100), 0) / 100;
  const shown = total ?? listedTotal;
  return (
    <aside className="oc-card desk-summary" aria-label="Summary">
      <div className="oc-section">
        <h2 className="desk-card-title">This enrolment</h2>
        <h3 className="desk-summary-label">Student</h3>
        {people.length === 0 ? <p className="oc-sub desk-summary-none">No student selected yet</p> : (
          <div className="desk-summary-row">
            <span>{people.map((person, index) => <span key={person.id} className="desk-summary-name"><strong>{person.name}</strong>{index === 0 && people.length > 1 && <span className="oc-sub"> pays the invoice</span>}</span>)}</span>
            {onChangePeople && !locked && <button type="button" className="link-button desk-summary-change" aria-label="Change the student" onClick={onChangePeople}>Change</button>}
          </div>
        )}
        <h3 className="desk-summary-label">Classes</h3>
        {classes.length === 0 ? <p className="oc-sub desk-summary-none">No class selected yet</p> : (
          <ul className="desk-summary-classes">
            {classes.map(item => {
              const price = classPrice(item, people.length, lines);
              return (
                <li key={item.id}>
                  <span className="desk-summary-class"><strong>{item.name}</strong><span className="oc-sub">{item.code}{item.starts && <>, starts <When value={item.starts} /></>}<Places left={item.placesLeft} /></span></span>
                  {price !== undefined && <span className="desk-summary-price">{formatMoney(price)}</span>}
                  {!locked && <button type="button" className="desk-summary-remove" aria-label={`Remove ${item.name}`} onClick={() => onRemoveClass(item.id)}><span aria-hidden="true">✕</span></button>}
                </li>
              );
            })}
          </ul>
        )}
        {discounted && <p className="oc-sub desk-summary-note">A discount is included in these prices.</p>}
      </div>
      <div className="desk-summary-foot">
        {covered > 0 && <p className="desk-summary-line"><span>Total</span><span>{formatMoney(shown)}</span></p>}
        {covered > 0 && <p className="desk-summary-line"><span>Gift voucher</span><span>−{formatMoney(covered)}</span></p>}
        <p className="desk-summary-total"><span>{covered > 0 ? 'To pay' : 'Total'}</span><strong>{formatMoney(covered > 0 ? due : shown)}</strong></p>
        {total === undefined && classes.length > 0 && <p className="oc-sub desk-summary-note">Listed fees. onCourse confirms the price at payment.</p>}
        {main && <button type="button" className="oc-btn oc-btn--primary desk-summary-main" disabled={main.disabled} onClick={main.onPress}>{main.label}</button>}
        {main?.disabled && main.why && <p className="oc-sub desk-summary-note">{main.why}</p>}
      </div>
    </aside>
  );
};

const time = new Intl.DateTimeFormat('en-AU', { hour: 'numeric', minute: '2-digit' });

/** Enrolments made on this screen since it was opened, newest first. */
const DeskLog = ({ log }: { log: readonly Logged[] }) => (
  <section className="oc-card desk-log" aria-labelledby="desk-log">
    <h2 id="desk-log" className="desk-card-title">At the desk today{log.length > 0 && ` (${log.length})`}</h2>
    {log.length === 0 && <p className="oc-sub desk-log-none">No enrolments at this desk yet. Each one is listed here as it is made.</p>}
    <ul className="desk-log-rows">
      {log.map(entry => (
        <li key={entry.at}><span className="desk-log-time">{time.format(new Date(entry.at)).replace(' ', '')}</span><span><strong>{listed(entry.people)}</strong> in {listed(entry.classes)}, {formatMoney(entry.total)}{entry.paidBy ? ` by ${entry.paidBy}` : entry.total === 0 ? '' : ', to pay later'}</span></li>
      ))}
    </ul>
    <p className="oc-sub desk-log-foot">On this screen since it was opened. <FullLink to="/list/enrolments">All enrolments</FullLink></p>
  </section>
);

/**
 * The front desk: enrol the person standing at the counter and record how they paid, in one pass.
 * It records a payment already taken (cash, or the college's own terminal) or leaves the invoice to be paid
 * later. It never takes a card itself. Nothing is saved until the person at the desk confirms what will happen.
 */
export const DeskPage = () => {
  const area = areaByKey('enrolments');
  const { canEnrol } = useSession();
  const { people, setPeople, classes, setClasses, priced, ready, applied, setPicked, reset } = useCart();
  const [methods, setMethods] = useState<Methods>({ status: 'loading' });
  const [how, setHow] = useState<string>('');
  const [emailStudents, setEmailStudents] = useState(true);
  const [emailInvoice, setEmailInvoice] = useState(true);
  const [step, setStep] = useState<Step>({ at: 'building' });
  const [stage, setStage] = useState<DeskStage>('student');
  const [handed, setHanded] = useState('');
  // A full class picked in the search: it is never added to the enrolment, only offered the waiting list.
  const [full, setFull] = useState<QuoteClass>();
  // Adding someone new, in place, when the search does not find them.
  const [adding, setAdding] = useState(false);
  // Gift vouchers applied to this enrolment. What each pays is worked out from the total, so it follows the price.
  const [vouchers, setVouchers] = useState<DeskVoucher[]>([]);
  // What this desk has enrolled since the screen was opened. Kept on this screen only; the enrolments list has them all.
  const [log, setLog] = useState<Logged[]>([]);
  // Until the person moves between steps themselves, the desk follows what the address chose (a person and class
  // sent from a record open straight at payment).
  const [params] = useSearchParams();
  const sent = useRef({ people: params.get('contact') ? 1 : 0, classes: params.get('class') ? 1 : 0 });
  const moved = useRef(sent.current.people + sent.current.classes === 0);
  const go = (to: DeskStage) => { moved.current = true; setStage(to); };
  useEffect(() => {
    if (moved.current || people.length < sent.current.people || classes.length < sent.current.classes) return;
    moved.current = true;
    setStage(firstStage({ people: people.length, classes: classes.length }));
  }, [people.length, classes.length]);
  const group = useId();

  useEffect(() => {
    const controller = new AbortController();
    // The most used way of paying comes first. How often each is used is only for the order: without it, the college's own order stands.
    Promise.all([deskPayments(controller.signal), recentPaymentUse(controller.signal)]).then(([items, use]) => setMethods({ status: 'ready', items: byUse(items, use) })).catch(() => { if (!controller.signal.aborted) setMethods({ status: 'failed' }); });
    return () => controller.abort();
  }, []);

  if (!area) return null;
  const nameOf = (id: number) => people.find(person => person.id === id)?.name ?? 'Student';
  const classOf = (id: number) => classes.find(item => item.id === id);
  const total = priced.status === 'priced' ? priced.quote.total : 0;
  const chosen = methods.status === 'ready' ? methods.items.find(method => String(method.id) === how) : undefined;
  // A class can fill between being chosen and being paid for, or arrive full from a link: it is never enrolled into here.
  const fullChosen = classes.filter(item => isFull(item.placesLeft));
  const cover = applyVouchers(total, vouchers);
  // What is left to pay in money once the vouchers have paid their part. Nothing left means no way of paying is needed.
  const due = cover.left;
  const byVoucher = total > 0 && due === 0;
  // The ways to pay are only asked for when there is money left to take.
  const needsPay = priced.status === 'priced' && total > 0 && !byVoucher;
  const canPay = fullChosen.length === 0 && priced.status === 'priced' && applied !== undefined && (byVoucher || how === LATER || chosen !== undefined);
  const payer = people[0];
  const free = priced.status === 'priced' && total === 0;
  const outcome: DeskOutcome = free ? { kind: 'free' } : !canPay ? { kind: 'undecided' } : byVoucher ? { kind: 'voucher' } : how === LATER || !chosen ? { kind: 'later', amount: formatMoney(due) } : { kind: 'paid', amount: formatMoney(due), by: chosen.name };

  const startAgain = () => { reset(); setFull(undefined); setAdding(false); setVouchers([]); setHow(''); setHanded(''); setEmailStudents(true); setEmailInvoice(true); setStep({ at: 'building' }); moved.current = true; setStage('student'); };
  const chosenCount = { people: people.length, classes: classes.length };
  const change = isCash(chosen?.name) && how !== LATER && !byVoucher ? cashChange(due, handed) : undefined;

  const save = () => {
    if (!canPay || priced.status !== 'priced' || !applied || step.at === 'saving') return;
    const paying = how === LATER || due === 0 ? undefined : chosen;
    const summary: Summary = { people: people.map(person => person.name), classes: classes.map(item => item.name), total, paidBy: paying?.name ?? null, paid: paying ? due : 0, byVoucher: cover.covered, emailStudents, emailInvoice };
    setStep({ at: 'saving' });
    saveEnrolment(people.map(person => person.id), classes.map(item => item.id), applied, { paymentId: paying?.id ?? null, amount: total, vouchers: cover.applied, emailStudents, emailInvoice }).then(
      saved => { setStep({ at: 'done', saved, summary }); setLog(current => [{ people: summary.people, classes: summary.classes, total: summary.total, paidBy: summary.paidBy, at: new Date().toISOString() }, ...current]); },
      (error: unknown) => {
        // A refusal is certain: nothing was saved. Anything else may have been saved before the answer was lost.
        if (error instanceof ApiError && (error.failure === 'rejected' || error.failure === 'forbidden')) setStep({ at: 'refused', reasons: error.detail ? error.detail.split(' ; ').map(reason => reason.trim()).filter(Boolean) : ['onCourse refused the enrolment and gave no reason.'] });
        else setStep({ at: 'unknown' });
      }
    );
  };

  if (canEnrol === false) {
    return (
      <>
        <Band area={area} title="Front desk" />
        <div className="page desk">
          <p className="banner" role="alert">Your role does not include enrolling, so the front desk is not open to you. Ask whoever manages onCourse at your college to change your role.</p>
        </div>
      </>
    );
  }

  if (step.at === 'done') {
    const { saved, summary } = step;
    return (
      <>
        <Band area={area} title="Front desk" />
        <div className="page desk">
          <section className="desk-done" aria-labelledby="desk-done">
            <h2 id="desk-done">Enrolled</h2>
            <p className="desk-lead">{listed(summary.people)} {summary.people.length === 1 ? 'is' : 'are'} enrolled in {listed(summary.classes)}.</p>
            <dl className="facts">
              <dt>Invoice</dt>
              <dd>{saved.invoiceId !== null ? <RecordLink entity="AbstractInvoice" id={saved.invoiceId}>{saved.invoiceNumber !== null ? `Invoice ${saved.invoiceNumber}` : 'Open the invoice'}</RecordLink> : 'Created'} for {formatMoney(summary.total)}</dd>
              <dt>Payment</dt>
              <dd>{[summary.byVoucher > 0 && `${formatMoney(summary.byVoucher)} paid by gift voucher`, summary.paidBy && `${formatMoney(summary.paid)} recorded by ${summary.paidBy}`].filter(Boolean).join(', and ') || (summary.total === 0 ? 'Nothing to pay' : '')}{!summary.paidBy && summary.total > 0 && saved.owing > 0 && `${summary.byVoucher > 0 ? '. ' : ''}${summary.byVoucher > 0 ? `${formatMoney(saved.owing)} is still owing.` : `Not paid yet. ${formatMoney(saved.owing)} is owing.`}`}</dd>
              <dt>Emails</dt>
              <dd>{[summary.emailStudents && 'a confirmation to each student', summary.emailInvoice && 'the invoice to the payer'].filter(Boolean).join(' and ') || 'None sent'}{(summary.emailStudents || summary.emailInvoice) && ', sent by onCourse shortly'}</dd>
            </dl>
            <p className="desk-actions"><button type="button" className="oc-btn oc-btn--primary" onClick={startAgain}>Enrol another student</button>{saved.invoiceId !== null && <RecordLink entity="AbstractInvoice" id={saved.invoiceId}>Open the invoice</RecordLink>}</p>
          </section>
          <DeskLog log={log} />
        </div>
      </>
    );
  }

  const locked = step.at === 'confirming' || step.at === 'saving';
  // The one button that moves the enrolment on, in the summary. On the last step it opens the check; it never saves by itself.
  const main: Main | undefined = step.at !== 'building' ? undefined
    : stage === 'student' ? { label: mainLabel(stage, outcome), disabled: !canOpenStage('classes', chosenCount), why: 'Select a student first.', onPress: () => go('classes') }
    : stage === 'classes' ? { label: mainLabel(stage, outcome), disabled: !canOpenStage('payment', chosenCount) || fullChosen.length > 0, why: fullChosen.length > 0 ? 'Remove the full class first.' : 'Add a class first.', onPress: () => go('payment') }
    : { label: mainLabel(stage, outcome), disabled: priced.status !== 'priced' || !(free || canPay), why: priced.status === 'priced' ? 'Choose how they are paying first.' : undefined, onPress: () => { if (free) setHow(LATER); setStep({ at: 'confirming' }); } };

  return (
    <>
      <System className="desk-kit">
        <h1 className="visually-hidden">Front desk</h1>
        <div className="desk-layout">
        <div className="oc-card desk-main">
        <Stepper label="Front desk steps" current={stage}
          onStep={key => go(key as DeskStage)}
          steps={[...DESK_STAGES.map((item, index) => ({ key: item.key, title: item.title, done: DESK_STAGES.findIndex(other => other.key === stage) > index, disabled: locked || !canOpenStage(item.key, chosenCount) })), { key: 'done', title: 'Done', disabled: true }]} />

        {stage === 'student' && (
        <section className="oc-section desk-step" aria-labelledby="desk-who">
          <h2 id="desk-who">Who is enrolling?</h2>
          {people.length > 0 && (
            <ul className="plain-list quote-chosen">
              {people.map((person, index) => (
                <li key={person.id}>
                  <span><strong>{person.name}</strong> {person.email && <span className="quiet">{person.email}</span>}{index === 0 && people.length > 1 && <span className="tag">Pays the invoice</span>}</span>
                  {!locked && <button type="button" className="link-button" onClick={() => setPeople(current => current.filter(item => item.id !== person.id))}>Remove<span className="visually-hidden"> {person.name}</span></button>}
                </li>
              ))}
            </ul>
          )}
          {!locked && <DeskPeople key={people.length} label={people.length === 0 ? 'Find the person' : 'Add another person'} has={id => people.some(person => person.id === id)} onSelect={person => setPeople(current => [...current, { id: person.id, name: person.name, email: person.email }])} />}
          {!locked && !adding && <button type="button" className="desk-newrow" onClick={() => setAdding(true)}>+ New walk-in student</button>}
          {!locked && adding && <DeskNewPerson onClose={() => setAdding(false)} onPerson={person => { setAdding(false); setPeople(current => current.some(item => item.id === person.id) ? current : [...current, person]); }} />}
        </section>
        )}

        {stage === 'classes' && (
        <section className="oc-section desk-step" aria-labelledby="desk-what">
          <h2 id="desk-what">Which class?</h2>
          {classes.length > 0 && <p className="desk-added" role="status">{classes.length === 1 ? `${classes[0]?.name ?? 'The class'} is` : `${classes.length} classes are`} in this enrolment. Add another, or continue.</p>}
          {!locked && <Finder<QuoteClass> key={classes.length} label={classes.length === 0 ? 'Find the class' : 'Add another class'} hint="Course name, course code or class code" suggest={suggestClasses} suggestTitle="Starting soon, with places left" find={findClasses} has={item => classes.some(other => other.id === item.id)} onAdd={item => { if (isFull(item.placesLeft)) setFull(item); else { setFull(undefined); setClasses(current => [...current, item]); } }} addLabel={item => isFull(item.placesLeft) ? item.waitingList ? 'Waiting list' : 'Full' : undefined}
            row={item => <span className={isFull(item.placesLeft) ? 'desk-full' : undefined}><strong>{item.name}</strong> <span className="quiet">{item.code}</span><br /><span className="quiet">Starts <When value={item.starts} /><Places left={item.placesLeft} /></span></span>} />}
          {!locked && full && <DeskWaiting key={full.id} item={full} people={people} onClose={() => setFull(undefined)} />}
          {fullChosen.length > 0 && <p className="banner" role="alert">{listed(fullChosen.map(item => item.name))} {fullChosen.length === 1 ? 'is' : 'are'} now full and cannot be enrolled into. Remove {fullChosen.length === 1 ? 'it' : 'them'} to go on.</p>}
          <p className="desk-next"><button type="button" className="oc-btn" onClick={() => go('student')}>Back</button></p>
        </section>
        )}

        {stage === 'payment' && (
        <section className="oc-section desk-step" aria-labelledby="desk-price">
          <h2 id="desk-price">The price</h2>
          {fullChosen.length > 0 && <p className="banner" role="alert">{listed(fullChosen.map(item => item.name))} {fullChosen.length === 1 ? 'is' : 'are'} full and cannot be enrolled into here. Go back and remove {fullChosen.length === 1 ? 'it' : 'them'}.</p>}
          {priced.status === 'empty' && <p className="muted">Choose a person and a class to see the price.</p>}
          {priced.status === 'pricing' && <p className="muted" role="status">Working out the price…</p>}
          {priced.status === 'failed' && <p className="banner" role="alert">The price could not be worked out. Your role may not include enrolling, or onCourse could not be reached.</p>}
          {priced.status === 'refused' && (
            <div className="banner" role="alert">
              <p><strong>onCourse will not accept this enrolment.</strong></p>
              <ul>{priced.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
            </div>
          )}
          {priced.status === 'priced' && (
            <>
              <ul className="plain-list desk-lines">
                {priced.quote.lines.map(line => {
                  const key = lineKey(line.contactId, line.classId);
                  return (
                    <li key={key}>
                      <span>{nameOf(line.contactId)}, {classOf(line.classId)?.name ?? 'Class'}
                        {line.discount > 0 && <span className="quiet"><br />{ready?.[key]?.find(offer => offer.id === applied?.[key])?.name ?? 'A discount'} applied</span>}
                        {!locked && <DiscountChoice label={`Discount for ${nameOf(line.contactId)} in ${classOf(line.classId)?.name ?? 'the class'}`} offers={ready?.[key] ?? []} value={applied?.[key] ?? null} onChange={choice => setPicked(current => ({ ...current, [key]: choice }))} />}
                      </span>
                      <strong>{formatMoney(line.total)}</strong>
                    </li>
                  );
                })}
              </ul>
              <p className="desk-total"><span>To pay, including GST</span> <strong>{formatMoney(total)}</strong></p>
              {payer && people.length > 1 && <p className="muted">One invoice, made out to {payer.name}.</p>}
            </>
          )}
        </section>
        )}

        {stage === 'payment' && priced.status === 'priced' && (
          <section className="oc-section desk-step" aria-labelledby="desk-pay">
            <h2 id="desk-pay">{free ? 'Confirm' : 'How are they paying?'}</h2>
            {!free && <DeskVouchers payerId={payer?.id} vouchers={vouchers} applied={cover.applied} locked={locked} onAdd={voucher => setVouchers(current => [...current, voucher])} onRemove={id => setVouchers(current => current.filter(item => item.id !== id))} />}
            {!free && cover.covered > 0 && <p className="desk-due" role="status">{byVoucher ? <>Gift voucher pays the whole <strong>{formatMoney(total)}</strong>. Nothing else to pay.</> : <>Gift voucher pays {formatMoney(cover.covered)}. <strong>{formatMoney(due)}</strong> left to pay.</>}</p>}
            {needsPay && methods.status === 'loading' && <p className="muted" role="status">Loading the ways to pay…</p>}
            {needsPay && methods.status === 'failed' && <p className="banner" role="alert">The ways to pay could not be read. You can still enrol now and take payment later.</p>}
            {needsPay && (
              <fieldset className="desk-pay" disabled={locked}>
                <legend className="visually-hidden">How are they paying?</legend>
                {methods.status === 'ready' && methods.items.map(method => (
                  <label key={method.id} className="desk-choice">
                    <input type="radio" name={group} value={String(method.id)} checked={how === String(method.id)} onChange={() => setHow(String(method.id))} />
                    <span><strong>{method.name}</strong></span>
                  </label>
                ))}
                <label className="desk-choice desk-choice-later">
                  <input type="radio" name={group} value={LATER} checked={how === LATER} onChange={() => setHow(LATER)} />
                  <span><strong>Pay later</strong><span className="quiet">Enrol now and leave the invoice owing.</span></span>
                </label>
              </fieldset>
            )}
            {needsPay && methods.status === 'ready' && methods.items.length > 0 && <p className="muted desk-pay-note">Choose how the payment was taken at the desk. This records it; it does not take the money.</p>}
            {needsPay && isCash(chosen?.name) && (
              <div className="desk-cash">
                <label htmlFor={`${group}-handed`}>Cash handed over</label>
                <input id={`${group}-handed`} inputMode="decimal" value={handed} disabled={locked} onChange={event => setHanded(event.target.value)} aria-describedby={`${group}-change`} />
                <p id={`${group}-change`} className="desk-change" aria-live="polite">
                  {change === undefined ? 'Type what they handed over to work out the change.' : 'change' in change ? <>Change to give: <strong>{formatMoney(change.change)}</strong></> : <>Short by <strong>{formatMoney(change.short)}</strong></>}
                </p>
              </div>
            )}
            {needsPay && <p className="muted">Paying by card through onCourse is not on this screen yet. Use <a href="/checkout">Checkout in existing onCourse</a> for that.</p>}
            <fieldset className="desk-emails" disabled={locked}>
              <legend>Emails onCourse will send</legend>
              <label><input type="checkbox" checked={emailStudents} onChange={event => setEmailStudents(event.target.checked)} /> A confirmation to each student</label>
              <label><input type="checkbox" checked={emailInvoice} onChange={event => setEmailInvoice(event.target.checked)} /> The invoice to {payer?.name ?? 'the payer'}</label>
            </fieldset>

            {step.at === 'building' && <p className="desk-next"><button type="button" className="oc-btn" onClick={() => go('classes')}>Back</button></p>}

            {(step.at === 'confirming' || step.at === 'saving') && (
              <div className="desk-confirm" role="group" aria-labelledby="desk-confirm">
                <h3 id="desk-confirm">Check before you confirm</h3>
                <ul>
                  <li>{listed(people.map(person => person.name))} will be enrolled in {listed(classes.map(item => item.name))}.</li>
                  <li>An invoice for {formatMoney(total)} will be created{payer ? `, made out to ${payer.name}` : ''}.</li>
                  {cover.covered > 0 && <li>{formatMoney(cover.covered)} will be taken from {vouchers.filter(voucher => cover.applied[voucher.id]).length === 1 ? `gift voucher ${vouchers.find(voucher => cover.applied[voucher.id])?.code ?? ''}` : 'the gift vouchers'}. This cannot be undone here.</li>}
                  <li>{free ? 'There is nothing to pay.' : byVoucher ? 'Nothing else is to be paid.' : how === LATER ? `No payment will be recorded. ${formatMoney(due)} will be owing.` : `A payment of ${formatMoney(due)} by ${chosen?.name ?? ''} will be recorded as received today.`}</li>
                  <li>{emailStudents || emailInvoice ? `onCourse will email ${[emailStudents && 'a confirmation to each student', emailInvoice && 'the invoice to the payer'].filter(Boolean).join(' and ')}.` : 'No emails will be sent.'}</li>
                </ul>
                <p className="desk-actions">
                  <button type="button" className="oc-btn oc-btn--primary" disabled={step.at === 'saving'} onClick={save}>{step.at === 'saving' ? 'Saving…' : 'Confirm'}</button>
                  <button type="button" className="oc-btn" disabled={step.at === 'saving'} onClick={() => setStep({ at: 'building' })}>Go back</button>
                </p>
              </div>
            )}

            {step.at === 'refused' && (
              <div className="banner" role="alert">
                <p><strong>Nothing was saved.</strong> onCourse refused the enrolment:</p>
                <ul>{step.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
                <p><button type="button" className="oc-btn" onClick={() => setStep({ at: 'building' })}>Change it and try again</button></p>
              </div>
            )}
            {step.at === 'unknown' && (
              <div className="banner" role="alert">
                <p><strong>We could not confirm whether this was saved.</strong> onCourse did not answer. Do not confirm again yet: open {payer ? <RecordLink entity="Contact" id={payer.id}>{payer.name}'s record</RecordLink> : 'the person\'s record'} and check whether the enrolment is there.</p>
                <p><button type="button" className="oc-btn" onClick={startAgain}>It is there: start the next person</button> <button type="button" className="oc-btn" onClick={() => setStep({ at: 'building' })}>It is not there: go back</button></p>
              </div>
            )}
          </section>
        )}
        </div>
        <div className="desk-side">
          <DeskSummary people={people} classes={classes} lines={priced.status === 'priced' ? priced.quote.lines : undefined} discounted={priced.status === 'priced' && priced.quote.lines.some(line => line.discount > 0)}
            total={priced.status === 'priced' ? total : undefined} covered={priced.status === 'priced' ? cover.covered : 0} due={due} locked={locked} main={main}
            onChangePeople={stage === 'student' ? undefined : () => go('student')} onRemoveClass={id => setClasses(current => current.filter(other => other.id !== id))} />
          <DeskLog log={log} />
        </div>
        </div>
        <p className="oc-sub desk-foot">Nothing is saved until you confirm at the end. For a quote without enrolling, use <FullLink to="/quote">Price an enrolment</FullLink>; for a card payment, <a href="/checkout">Checkout in existing onCourse</a>.</p>
      </System>
    </>
  );
};
