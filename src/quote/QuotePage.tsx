import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { useLater, worthSearching } from '../lists/useLater';
import { useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/http';
import { formatMoney } from '../lists/rules';
import { RecordLink, Section, When } from '../records/kit';
import { areaByKey } from '../registry';
import { Band } from '../shell/Band';
import { classById, discountOffers, findClasses, suggestClasses, findPeople, lineKey, personById, priceQuote, type DiscountOffer, type Quote, type QuoteClass, type QuotePerson } from './api';

export type Found<T> = { status: 'idle' } | { status: 'searching' } | { status: 'done'; items: T[] } | { status: 'failed' };
export type Priced = { status: 'empty' } | { status: 'pricing' } | { status: 'priced'; quote: Quote } | { status: 'refused'; reasons: string[] } | { status: 'failed' };

/**
 * One search box and its results. Each result is added with its own button; nothing is added by typing.
 * With `suggest`, clicking into the empty box offers a short list to pick from, under `suggestTitle`, so a search
 * need not start from a blank box. People are never suggested: a counter screen should not list names unasked.
 */
export const Finder = <T extends { id: number }>({ label, hint, find, has, onAdd, row, suggest, suggestTitle, addLabel }: { label: string; hint: string; find: (typed: string) => Promise<T[]>; has: (item: T) => boolean; onAdd: (item: T) => void; /** What the button beside a result says, when it is not a plain Add. */ addLabel?: (item: T) => string | undefined; row: (item: T) => ReactNode; suggest?: () => Promise<T[]>; suggestTitle?: string }) => {
  const [typed, setTyped] = useState('');
  const [found, setFound] = useState<Found<T>>({ status: 'idle' });
  const [offered, setOffered] = useState<T[]>();
  const [asked, setAsked] = useState(false);
  const offer = () => {
    if (!suggest || asked) return;
    setAsked(true);
    // A failed suggestion is not an error to show: the box still searches.
    suggest().then(setOffered, () => setOffered([]));
  };
  const suggesting = suggest !== undefined && !typed.trim() && found.status === 'idle' && offered !== undefined && offered.length > 0;
  const field = useId();
  const search = (event: FormEvent) => {
    event.preventDefault();
    if (!typed.trim()) return;
    setFound({ status: 'searching' });
    find(typed).then(items => setFound({ status: 'done', items })).catch(() => setFound({ status: 'failed' }));
  };
  // Results appear as you type, once typing pauses. An answer to an earlier wording is dropped.
  const paused = useLater(typed);
  useEffect(() => {
    if (paused !== typed) return;
    if (!worthSearching(paused)) { if (!paused.trim()) setFound({ status: 'idle' }); return; }
    let current = true;
    setFound(was => was.status === 'done' ? was : { status: 'searching' });
    find(paused).then(items => { if (current) setFound({ status: 'done', items }); }, () => { if (current) setFound({ status: 'failed' }); });
    return () => { current = false; };
  }, [paused]);
  return (
    <div className="finder">
      <form className="list-search" role="search" aria-label={`Search to ${label.charAt(0).toLowerCase()}${label.slice(1)}`} onSubmit={search}>
        <label htmlFor={field}>{label}</label>
        <input id={field} type="search" value={typed} onFocus={offer} onChange={event => setTyped(event.target.value)} placeholder={hint} autoComplete="off" />
        <button type="submit" className="button">Search</button>
      </form>
      {suggesting && (
        <div className="finder-suggest">
          <p className="finder-suggest-title" id={`${field}-suggest`}>{suggestTitle ?? 'Suggestions'}</p>
          <ul className="plain-list finder-results" aria-labelledby={`${field}-suggest`}>
            {offered.map(item => (
              <li key={item.id}>
                <span>{row(item)}</span>
                {has(item) ? <span className="quiet">Added</span> : <button type="button" className="button button-quiet" onClick={() => onAdd(item)}>{addLabel?.(item) ?? 'Add'}</button>}
              </li>
            ))}
          </ul>
          <p className="muted">Or type a course name, course code or class code to find any other class.</p>
        </div>
      )}
      {found.status === 'searching' && <p className="muted" role="status">Searching…</p>}
      {found.status === 'failed' && <p className="banner" role="alert">The search could not be run. Try simpler words.</p>}
      {found.status === 'done' && found.items.length === 0 && <p className="muted">Nothing matches that.</p>}
      {found.status === 'done' && found.items.length > 0 && (
        <ul className="plain-list finder-results">
          {found.items.map(item => (
            <li key={item.id}>
              <span>{row(item)}</span>
              {has(item) ? <span className="quiet">Added</span> : <button type="button" className="button button-quiet" onClick={() => onAdd(item)}>{addLabel?.(item) ?? 'Add'}</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/** The discounts on offer for one line. Nothing is shown when there are none to choose from. */
export const DiscountChoice = ({ label, offers, value, onChange }: { label: string; offers: DiscountOffer[]; value: number | null; onChange: (choice: number | null) => void }) => {
  if (offers.length === 0) return null;
  return (
    <select className="quote-discount" aria-label={label} value={value === null ? '' : String(value)} onChange={event => onChange(event.target.value === '' ? null : Number(event.target.value))}>
      {offers.map(offer => <option key={offer.id} value={offer.id}>{offer.name}</option>)}
      <option value="">No discount</option>
    </select>
  );
};

export const reasonsFrom = (error: unknown): Priced => {
  if (error instanceof ApiError && error.failure === 'rejected' && error.detail) return { status: 'refused', reasons: error.detail.split(' ; ').map(reason => reason.trim()).filter(Boolean) };
  return { status: 'failed' };
};

/**
 * The cart behind both the quote and the front desk: who, which classes, the discounts the server offers on each
 * line, and the price as the server would charge it. Everything here only reads.
 */
export const useCart = () => {
  const [params] = useSearchParams();
  const [people, setPeople] = useState<QuotePerson[]>([]);
  const [classes, setClasses] = useState<QuoteClass[]>([]);
  const [priced, setPriced] = useState<Priced>({ status: 'empty' });
  // What the server offers each person on each class, and any choice made here that differs from the first offer.
  const [offers, setOffers] = useState<{ cart: string; byLine: Record<string, DiscountOffer[]> } | undefined>();
  const [picked, setPicked] = useState<Record<string, number | null>>({});

  // A class or a person can be handed in by the page that linked here.
  useEffect(() => {
    const controller = new AbortController();
    const klass = Number(params.get('class'));
    const person = Number(params.get('contact'));
    if (Number.isInteger(klass) && klass > 0) classById(klass, controller.signal).then(found => { if (found) setClasses(current => current.some(item => item.id === found.id) ? current : [...current, found]); }).catch(() => undefined);
    if (Number.isInteger(person) && person > 0) personById(person, controller.signal).then(found => { if (found) setPeople(current => current.some(item => item.id === found.id) ? current : [...current, found]); }).catch(() => undefined);
    return () => controller.abort();
  }, [params]);

  const peopleKey = people.map(person => person.id).join(',');
  const classKey = classes.map(item => item.id).join(',');
  const cart = `${peopleKey}|${classKey}`;

  // First, what discounts are on offer for each line. Only reads.
  useEffect(() => {
    if (!peopleKey || !classKey) { setOffers(undefined); return; }
    const controller = new AbortController();
    const personIds = peopleKey.split(',').map(Number);
    const classIds = classKey.split(',').map(Number);
    const lines = personIds.flatMap(contactId => classIds.map(classId => ({ contactId, classId })));
    void Promise.all(lines.map(line => discountOffers(line.contactId, line.classId, classIds, personIds[0] as number, controller.signal).catch(() => [] as DiscountOffer[])))
      .then(found => { if (!controller.signal.aborted) setOffers({ cart, byLine: Object.fromEntries(lines.map((line, index) => [lineKey(line.contactId, line.classId), found[index] ?? []])) }); });
    return () => controller.abort();
  }, [peopleKey, classKey, cart]);

  // The discount on each line: what was picked here if it is still on offer, otherwise the first one offered.
  const ready = offers?.cart === cart ? offers.byLine : undefined;
  const applied = ready ? Object.fromEntries(Object.entries(ready).map(([key, list]) => {
    const choice = picked[key];
    return [key, choice === null ? null : list.some(offer => offer.id === choice) ? choice as number : list[0]?.id ?? null];
  })) : undefined;
  const appliedKey = applied ? JSON.stringify(applied) : '';

  // Then the price, with those discounts.
  useEffect(() => {
    if (!peopleKey || !classKey) { setPriced({ status: 'empty' }); return; }
    if (!appliedKey) { setPriced({ status: 'pricing' }); return; }
    const controller = new AbortController();
    setPriced({ status: 'pricing' });
    priceQuote(peopleKey.split(',').map(Number), classKey.split(',').map(Number), JSON.parse(appliedKey) as Record<string, number | null>, controller.signal)
      .then(quote => setPriced({ status: 'priced', quote }))
      .catch((error: unknown) => { if (!controller.signal.aborted) setPriced(reasonsFrom(error)); });
    return () => controller.abort();
  }, [peopleKey, classKey, appliedKey]);

  const reset = () => { setPeople([]); setClasses([]); setPicked({}); };
  return { people, setPeople, classes, setClasses, priced, ready, applied, setPicked, reset };
};

/**
 * Prices an enrolment without making it: who, which classes, and what the server would charge. It uses the
 * checkout's own check-and-price step, which saves nothing. There is no way to enrol from this screen.
 */
export const QuotePage = () => {
  const area = areaByKey('enrolments');
  const { people, setPeople, classes, setClasses, priced, ready, applied, setPicked } = useCart();
  if (!area) return null;
  const nameOf = (id: number) => people.find(person => person.id === id)?.name ?? 'Student';
  const classOf = (id: number) => classes.find(item => item.id === id);

  return (
    <>
      <Band area={area} title="Price an enrolment" action={<a className="button button-quiet" href="/checkout">Enrol in existing onCourse</a>} />
      <div className="page page-wide">
        <p className="lede">Work out what an enrolment would cost, and whether it would be accepted, without making it. Nothing on this screen is saved.</p>
        <div className="record-grid">
          <Section title="Who" count={people.length}>
            {people.length > 0 && (
              <ul className="plain-list quote-chosen">
                {people.map(person => (
                  <li key={person.id}>
                    <span><RecordLink entity="Contact" id={person.id}>{person.name}</RecordLink> {person.email && <span className="quiet">{person.email}</span>}</span>
                    <button type="button" className="link-button" onClick={() => setPeople(current => current.filter(item => item.id !== person.id))}>Remove<span className="visually-hidden"> {person.name}</span></button>
                  </li>
                ))}
              </ul>
            )}
            <Finder<QuotePerson> label="Find a person" hint="First name, last name or email" find={findPeople} has={item => people.some(person => person.id === item.id)} onAdd={item => setPeople(current => [...current, item])}
              row={item => <><strong>{item.name}</strong> {item.email && <span className="quiet">{item.email}</span>}</>} />
          </Section>
          <Section title="Which classes" count={classes.length}>
            {classes.length > 0 && (
              <ul className="plain-list quote-chosen">
                {classes.map(item => (
                  <li key={item.id}>
                    <span><RecordLink entity="CourseClass" id={item.id}>{item.name}</RecordLink> <span className="quiet">{item.code}</span></span>
                    <button type="button" className="link-button" onClick={() => setClasses(current => current.filter(other => other.id !== item.id))}>Remove<span className="visually-hidden"> {item.name}</span></button>
                  </li>
                ))}
              </ul>
            )}
            <Finder<QuoteClass> label="Find a class" hint="Course name, course code or class code" find={findClasses} suggest={suggestClasses} suggestTitle="Starting soon, with places left" has={item => classes.some(other => other.id === item.id)} onAdd={item => setClasses(current => [...current, item])}
              row={item => <><strong>{item.name}</strong> <span className="quiet">{item.code}</span><br /><span className="quiet">Starts <When value={item.starts} />{item.placesLeft !== null && `, ${item.placesLeft} ${item.placesLeft === 1 ? 'place' : 'places'} left`}</span></>} />
          </Section>
        </div>

        <Section title="The price">
          {priced.status === 'empty' && <p className="muted">Add at least one person and one class to see a price.</p>}
          {priced.status === 'pricing' && <p className="muted" role="status">Working out the price…</p>}
          {priced.status === 'failed' && <p className="banner" role="alert">The price could not be worked out. Your role may not include enrolling, or onCourse could not be reached.</p>}
          {priced.status === 'refused' && (
            <div className="banner" role="alert">
              <p><strong>onCourse would not accept this enrolment.</strong></p>
              <ul>{priced.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
              <p>Remove what is refused to price the rest.</p>
            </div>
          )}
          {priced.status === 'priced' && (
            <>
              <p className="places-figure"><strong>{formatMoney(priced.quote.total)}</strong> in total, including GST</p>
              <div className="roll">
                <table className="roll-table">
                  <caption className="visually-hidden">The price, line by line</caption>
                  <thead><tr><th scope="col">Person</th><th scope="col">Class</th><th scope="col" className="figure">Fee</th><th scope="col" className="figure">Discount</th><th scope="col" className="figure">GST</th><th scope="col" className="figure">To pay</th></tr></thead>
                  <tbody>
                    {priced.quote.lines.map(line => (
                      <tr key={`${line.contactId}/${line.classId}`}>
                        <td>{nameOf(line.contactId)}</td>
                        <td>{classOf(line.classId)?.name ?? 'Class'} <span className="quiet">{classOf(line.classId)?.code}</span></td>
                        <td className="figure">{formatMoney(line.fee)}</td>
                        <td className="figure">
                          {line.discount ? formatMoney(-line.discount) : <span className="quiet">None</span>}
                          <DiscountChoice label={`Discount for ${nameOf(line.contactId)} in ${classOf(line.classId)?.name ?? 'the class'}`} offers={ready?.[lineKey(line.contactId, line.classId)] ?? []} value={applied?.[lineKey(line.contactId, line.classId)] ?? null}
                            onChange={choice => setPicked(current => ({ ...current, [lineKey(line.contactId, line.classId)]: choice }))} />
                        </td>
                        <td className="figure">{formatMoney(line.tax)}</td>
                        <td className="figure"><strong>{formatMoney(line.total)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted">Each person is priced for each class. A discount the server offers for a person and class is applied, and can be changed or removed on its line. Promotional codes, vouchers and funding are not applied on this screen yet.</p>
            </>
          )}
          <p className="note">Nothing has been saved and nobody has been enrolled. To enrol, use Checkout in the existing onCourse.</p>
        </Section>
      </div>
    </>
  );
};
