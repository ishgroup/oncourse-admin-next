import { Notes } from './Notes';
import { getApplication, getPaymentIn, getRoom, getSite, getWaitingList, type ApplicationRecord, type PaymentInRecord, type RoomRecord, type SiteRecord, type WaitingListRecord } from '../api/records';
import { formatMoney } from '../lists/rules';
import { ClassPeek } from './ClassPeek';
import { Day, Fact, RecordFrame, RecordLink, RelatedList, Section, Standing, When } from './kit';
import { addressLine, applicationStanding, paymentSplit, paymentStanding, siteKinds, siteSeats } from './recordRules';

const APPLICATION_STATUSES = ['New', 'In progress', 'Offered', 'Rejected', 'Withdrawn'] as const;

/**
 * What may be changed about an application: its status, the date to enrol by, and the reason. An accepted
 * application keeps its status (the server refuses a change), and "Accepted" is never chosen here: an application
 * is accepted by enrolling the student. The fee offered is money and is not changed here.
 */
export const applicationFields = (status: string): EditField[] => [
  ...(status === 'Accepted' ? [] : [{ key: 'status', label: 'Status', kind: 'select', options: APPLICATION_STATUSES.map(value => ({ value, label: value })) }] satisfies EditField[]),
  { key: 'enrolBy', label: 'Enrol by', kind: 'date', optional: true },
  { key: 'reason', label: 'Reason', kind: 'textarea', optional: true, hint: 'Why it was offered, rejected or withdrawn.' }
];

/** onCourse emails the student a decision when an application becomes Offered or Rejected, where the college has that automation on. */
export const applicationWarning = (changes: Whole, studentName: string | null): string | undefined => {
  const who = studentName?.trim() || 'the student';
  if (changes.status === 'Offered') return `Saving this emails ${who} an offer of a place, if the college's "Send application decision" automation is switched on. An email cannot be unsent.`;
  if (changes.status === 'Rejected') return `Saving this emails ${who} that the application was not successful, if the college's "Send application decision" automation is switched on. An email cannot be unsent.`;
  return undefined;
};

const ApplicationBody = ({ value, replace }: { value: ApplicationRecord; replace: (next: ApplicationRecord) => void }) => {
  const path = wholePath('application', value.id);
  const may = useMayChange(path);
  return (
    <>
      <div className="record-head">
        <Standing items={[applicationStanding(value)]} />
      </div>
      <div className="record-grid">
        <Section title="Who and what">
          <dl className="facts facts-one">
            <Fact label="Student"><RecordLink entity="Contact" id={value.contactId}>{value.studentName}</RecordLink></Fact>
            <Fact label="Course"><RecordLink entity="Course" id={value.courseId}>{value.courseName}</RecordLink></Fact>
          </dl>
        </Section>
        <EditFields title="The offer" what="the application details" role="changing applications" record={value as unknown as Whole} fields={applicationFields(value.status)} may={may}
          save={(shown, changes) => saveWhole(path, shown, changes)} onSaved={now => replace(now as unknown as ApplicationRecord)}
          confirm={changes => applicationWarning(changes, value.studentName)} confirmLabel="Save and send"
          note={value.status === 'Accepted' ? <p className="edit-hint">This application has been accepted, so its status can no longer change.</p> : undefined}>
          <dl className="facts">
            <Fact label="Fee offered">{value.feeOverride === null ? null : formatMoney(value.feeOverride)}</Fact>
            <Fact label="Enrol by"><Day value={value.enrolBy} /></Fact>
          </dl>
          {value.feeOverride === null && <p className="muted">No special fee. The student pays the class fee.</p>}
        </EditFields>
        <Section title="How it was made">
          <dl className="facts">
            <Fact label="Applied"><Day value={value.applicationDate} /></Fact>
            <Fact label="Source">{value.source}</Fact>
            <Fact label="Created by">{value.createdBy}</Fact>
          </dl>
        </Section>
      </div>
      {value.reason && <Section title="Reason"><p className="note">{value.reason}</p></Section>}
      <Notes entity="Application" id={value.id} />
    </>
  );
};

export const ApplicationRecordPage = () => (
  <RecordFrame<ApplicationRecord> noun="application" load={getApplication} title={record => record.studentName ?? 'Application'}>
    {(value, _id, replace) => <ApplicationBody value={value} replace={replace} />}
  </RecordFrame>
);

import { EditFields, type EditField } from '../save/EditFields';
import { saveWhole, wholePath, type Whole } from '../save/save';
import { useMayChange } from '../save/useMayChange';

/**
 * What may be changed about a waiting list entry: how many places are wanted, and the staff notes. The server
 * requires a positive number of places and notes under 32,000 characters. The student's own words are not changed.
 */
export const WAITING_LIST_FIELDS: EditField[] = [
  { key: 'studentCount', label: 'Places wanted', kind: 'number', problem: value => value.trim() && !/^[1-9]\d*$/.test(value.trim()) ? 'Enter a whole number, 1 or more.' : undefined },
  { key: 'privateNotes', label: 'Staff notes', kind: 'textarea', optional: true, hint: 'Seen by staff only.', problem: value => value.length > 32000 ? 'Staff notes cannot be longer than 32,000 characters.' : undefined }
];

const WaitingListBody = ({ value, replace }: { value: WaitingListRecord; replace: (next: WaitingListRecord) => void }) => {
  const path = wholePath('waitingList', value.id);
  const may = useMayChange(path);
  return (
    <>
      <div className="record-grid">
        <Section title="Who and what">
          <dl className="facts facts-one">
            <Fact label="Student"><RecordLink entity="Contact" id={value.contactId}>{value.studentName}</RecordLink></Fact>
            <Fact label="Course"><RecordLink entity="Course" id={value.courseId}>{value.courseName}</RecordLink></Fact>
          </dl>
        </Section>
        <EditFields title="The request" what="the waiting list details" role="changing waiting lists" record={value as unknown as Whole} fields={WAITING_LIST_FIELDS} may={may}
          save={(shown, changes) => saveWhole(path, shown, changes)} onSaved={now => replace(now as unknown as WaitingListRecord)}>
          <dl className="facts">
            <Fact label="Places wanted">{value.studentCount}</Fact>
            <Fact label="Asked"><When value={value.createdOn} /></Fact>
          </dl>
          {value.privateNotes && <><h3 className="edit-sub">Staff notes</h3><p className="note">{value.privateNotes}</p></>}
        </EditFields>
      </div>
      {value.studentNotes && <Section title="From the student"><p className="note">{value.studentNotes}</p></Section>}
    </>
  );
};

export const WaitingListRecordPage = () => (
  <RecordFrame<WaitingListRecord> noun="waiting list entry" load={getWaitingList} title={record => record.studentName ?? 'Waiting list entry'}>
    {(value, _id, replace) => <WaitingListBody value={value} replace={replace} />}
  </RecordFrame>
);

const PaymentInBody = ({ value }: { value: PaymentInRecord }) => {
  const split = paymentSplit(value);
  return (
    <>
      <div className="record-head">
        <Standing items={[paymentStanding(value)]} />
      </div>
      <div className="record-grid">
        <Section title="Amount">
          <p className="places-figure"><strong>{formatMoney(value.amount)}</strong> by {value.paymentInType ?? 'an unrecorded method'}</p>
          {split.left > 0 && <p className="muted">{formatMoney(split.left)} of this is not against an invoice.</p>}
        </Section>
        <Section title="Who and when">
          <dl className="facts">
            <Fact label="Paid by"><RecordLink entity="Contact" id={value.payerId}>{value.payerName}</RecordLink></Fact>
            <Fact label="Paid"><Day value={value.datePayed} /></Fact>
            <Fact label="Source">{value.source}</Fact>
            <Fact label="Taken by">{value.createdBy}</Fact>
          </dl>
        </Section>
        <Section title="Banking">
          <dl className="facts">
            <Fact label="Banked"><Day value={value.dateBanked} /></Fact>
            <Fact label="Site">{value.administrationCenterName}</Fact>
            <Fact label="Account">{value.accountInName}</Fact>
          </dl>
          {!value.dateBanked && <p className="muted">Not banked yet.</p>}
        </Section>
      </div>
      <Section title="Invoices paid" count={value.invoices.length}>
        {value.invoices.length === 0 ? <p className="muted">This payment is not against any invoice.</p> : (
          <div className="roll">
            <table className="roll-table">
              <thead><tr><th scope="col">Invoice</th><th scope="col">Due</th><th scope="col" className="figure">Paid here</th><th scope="col" className="figure">Still owing</th></tr></thead>
              <tbody>
                {value.invoices.map(invoice => (
                  <tr key={invoice.id}>
                    <td><RecordLink entity="AbstractInvoice" id={invoice.id}>Invoice {invoice.invoiceNumber}</RecordLink></td>
                    <td><Day value={invoice.dateDue} /></td>
                    <td className="figure">{formatMoney(invoice.amount)}</td>
                    <td className="figure">{formatMoney(invoice.amountOwing)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
};

export const PaymentInRecordPage = () => (
  <RecordFrame<PaymentInRecord> noun="payment" load={getPaymentIn} title={record => `Payment from ${record.payerName ?? 'an unnamed payer'}`}>
    {value => <PaymentInBody value={value} />}
  </RecordFrame>
);

const RoomFacts = ({ room }: { room: RoomRecord }) => (
  <dl className="facts">
    <Fact label="Seats">{room.seatedCapacity}</Fact>
    <Fact label="Online room">{room.virtualRoomUrl}</Fact>
  </dl>
);

/**
 * What may be changed about a site: its name, its street address, whether the website shows it, and the three notes
 * on getting there. The server trims the text and refuses a name another site already has. Whether the site is
 * online, its time zone, country, map position, rooms, timetable rules and tags are not offered: saving a site also
 * rewrites its room list, so the rooms go back exactly as they were read a moment before.
 */
export const SITE_FIELDS: EditField[] = [
  { key: 'name', label: 'Name', problem: value => value.trim().length > 150 ? 'A site name cannot be longer than 150 characters.' : undefined },
  { key: 'street', label: 'Street', optional: true },
  { key: 'suburb', label: 'Suburb', optional: true },
  { key: 'state', label: 'State', optional: true },
  { key: 'postcode', label: 'Postcode', optional: true },
  { key: 'isShownOnWeb', label: 'Shown on the website', kind: 'yesno' },
  { key: 'drivingDirections', label: 'Driving', kind: 'textarea', optional: true, hint: 'Can be shown on the college website.' },
  { key: 'publicTransportDirections', label: 'Public transport', kind: 'textarea', optional: true, hint: 'Can be shown on the college website.' },
  { key: 'specialInstructions', label: 'Special instructions', kind: 'textarea', optional: true, hint: 'Can be shown on the college website.' }
];

const SiteBody = ({ value, replace }: { value: SiteRecord; replace: (next: SiteRecord) => void }) => {
  const address = [addressLine(value), value.country?.name].filter(Boolean).join(', ');
  const path = wholePath('site', value.id);
  const may = useMayChange(path);
  return (
    <>
      <div className="record-head">
        <Standing items={siteKinds(value)} />
      </div>
      <div className="record-grid">
        <EditFields title="The site" what="the site details" role="changing sites" record={value as unknown as Whole} fields={SITE_FIELDS} may={may}
          save={(shown, changes) => saveWhole(path, shown, changes)} onSaved={now => replace(now as unknown as SiteRecord)}>
          {address ? <p>{address}</p> : <p className="muted">{value.isVirtual ? 'An online site has no address.' : 'No address is recorded.'}</p>}
          <dl className="facts">
            <Fact label="Time zone">{value.timezone}</Fact>
          </dl>
        </EditFields>
        <Section title="Size">
          <p className="places-figure"><strong>{siteSeats(value)}</strong> seats in {value.rooms.length} {value.rooms.length === 1 ? 'room' : 'rooms'}</p>
        </Section>
      </div>
      <Section title="Rooms" count={value.rooms.length}>
        {value.rooms.length === 0 ? <p className="muted">This site has no rooms yet. A class needs a room to be held here.</p> : (
          <div className="roll">
            <table className="roll-table">
              <thead><tr><th scope="col">Room</th><th scope="col" className="figure">Seats</th></tr></thead>
              <tbody>
                {value.rooms.map(room => (
                  <tr key={room.id}>
                    <td><RecordLink entity="Room" id={room.id}>{room.name}</RecordLink></td>
                    <td className="figure">{room.seatedCapacity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      {value.drivingDirections && <Section title="Driving"><p className="note">{value.drivingDirections}</p></Section>}
      {value.publicTransportDirections && <Section title="Public transport"><p className="note">{value.publicTransportDirections}</p></Section>}
      {value.specialInstructions && <Section title="Special instructions"><p className="note">{value.specialInstructions}</p></Section>}
      <RelatedList title="Classes held here" entity="CourseClass" search={`room.site.id == ${value.id}`} empty="No classes are held at this site." recordKey={`site/${value.id}`} peek={id => <ClassPeek id={id} />} />
    </>
  );
};

export const SiteRecordPage = () => (
  <RecordFrame<SiteRecord> noun="site" load={getSite} title={record => record.name}>
    {(value, _id, replace) => <SiteBody value={value} replace={replace} />}
  </RecordFrame>
);

/**
 * What may be changed about a room: its name, how many it seats, and the notes on finding it and what it has. The
 * server trims the text and keeps the room on its site. Its site, timetable rules, tags and link are not offered.
 */
export const ROOM_FIELDS: EditField[] = [
  { key: 'name', label: 'Name', problem: value => value.trim().length > 150 ? 'A room name cannot be longer than 150 characters.' : undefined },
  { key: 'seatedCapacity', label: 'Seats', kind: 'number', problem: value => value.trim() && !/^\d+$/.test(value.trim()) ? 'Enter a whole number, 0 or more.' : undefined },
  { key: 'directions', label: 'Finding the room', kind: 'textarea', optional: true, hint: 'Can be shown on the college website.' },
  { key: 'facilities', label: 'Facilities', kind: 'textarea', optional: true, hint: 'Can be shown on the college website.' }
];

const RoomBody = ({ value, replace }: { value: RoomRecord; replace: (next: RoomRecord) => void }) => {
  const path = wholePath('room', value.id);
  const may = useMayChange(path);
  return (
    <>
      <div className="record-grid">
        <EditFields title="The room" what="the room details" role="changing rooms" record={value as unknown as Whole} fields={ROOM_FIELDS} may={may}
          save={(shown, changes) => saveWhole(path, shown, changes)} onSaved={now => replace(now as unknown as RoomRecord)}>
          <RoomFacts room={value} />
        </EditFields>
        <Section title="Where">
          <dl className="facts facts-one">
            <Fact label="Site"><RecordLink entity="Site" id={value.siteId}>Open the site</RecordLink></Fact>
          </dl>
        </Section>
      </div>
      {value.directions && <Section title="Finding the room"><p className="note">{value.directions}</p></Section>}
      {value.facilities && <Section title="Facilities"><p className="note">{value.facilities}</p></Section>}
      <RelatedList title="Classes held here" entity="CourseClass" search={`room.id == ${value.id}`} empty="No classes are held in this room." recordKey={`room/${value.id}`} peek={id => <ClassPeek id={id} />} />
    </>
  );
};

export const RoomRecordPage = () => (
  <RecordFrame<RoomRecord> noun="room" load={getRoom} title={record => record.name}>
    {(value, _id, replace) => <RoomBody value={value} replace={replace} />}
  </RecordFrame>
);
