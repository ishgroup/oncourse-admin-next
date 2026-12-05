import type { FakeList, FakeServer } from '../fake-server';
import { LIST_ENTITY } from '../registry/functions.access';

// Everything here is invented for the preview: a college, people and figures that do not exist.
// Nothing is copied from a real onCourse system.

const SITE = { id: 1, name: 'Riverbend campus' };
const ROOMS = [
  { id: 1, name: 'Kitchen 2', seatedCapacity: 16, siteId: 1 },
  { id: 2, name: 'Room 1', seatedCapacity: 24, siteId: 1 },
  { id: 3, name: 'Workshop', seatedCapacity: 12, siteId: 1 },
  { id: 4, name: 'Online room', seatedCapacity: 30, siteId: 2 }
];
const roomSite = (room: typeof ROOMS[number]) => room.siteId === 1 ? SITE.name : 'Online';

const COURSES = [
  { id: 1, name: 'Barista Basics', code: 'BAR', fee: 120, vet: false, byApplication: false, hours: 9 },
  { id: 2, name: 'Entry to Care', code: 'CARE', fee: 185, vet: true, byApplication: true, hours: 24 },
  { id: 3, name: 'First Aid', code: 'FA', fee: 150, vet: true, byApplication: false, hours: 8 },
  { id: 4, name: 'Watercolour for Beginners', code: 'ART', fee: 240, vet: false, byApplication: false, hours: 12 },
  { id: 5, name: 'Spanish Level 1', code: 'SPA', fee: 280, vet: false, byApplication: false, hours: 16 },
  { id: 6, name: 'Excel Essentials', code: 'XL', fee: 95, vet: false, byApplication: false, hours: 6 }
];

const PEOPLE = ['Sam Lee', 'Kim Tran', 'Priya Nair', 'Jack O\'Brien', 'Mei Chen', 'Tom Baker', 'Aisha Khan', 'Luca Rossi', 'Hannah Wright', 'Ben Carter', 'Zoe Martin', 'Omar Haddad', 'Ella Novak', 'Ravi Patel']
  .map((name, index) => ({ id: 10 + index, name, first: name.split(' ')[0] ?? '', last: name.split(' ').slice(1).join(' '), studentNumber: 1040 + index }));
const TUTORS = [{ id: 50, name: 'Rosa Example', first: 'Rosa', last: 'Example' }, { id: 51, name: 'Dev Sample', first: 'Dev', last: 'Sample' }];
const COMPANY = { id: 60, name: 'Harbour Aged Care' };

interface PreviewClass { id: number; course: typeof COURSES[number]; code: string; start: string; weeks: number; room: typeof ROOMS[number]; tutor: typeof TUTORS[number]; max: number; students: number; cancelled?: boolean }
const CLASSES: PreviewClass[] = [
  { id: 200, course: COURSES[0]!, code: '3', start: '2027-02-08', weeks: 3, room: ROOMS[0]!, tutor: TUTORS[0]!, max: 12, students: 9 },
  { id: 201, course: COURSES[0]!, code: '2', start: '2026-10-12', weeks: 3, room: ROOMS[0]!, tutor: TUTORS[0]!, max: 12, students: 11 },
  { id: 202, course: COURSES[1]!, code: '1', start: '2027-02-15', weeks: 6, room: ROOMS[1]!, tutor: TUTORS[1]!, max: 20, students: 6 },
  { id: 203, course: COURSES[2]!, code: '14', start: '2026-12-12', weeks: 1, room: ROOMS[1]!, tutor: TUTORS[1]!, max: 16, students: 16 },
  { id: 204, course: COURSES[2]!, code: '15', start: '2027-01-23', weeks: 1, room: ROOMS[1]!, tutor: TUTORS[1]!, max: 16, students: 4 },
  { id: 205, course: COURSES[3]!, code: '7', start: '2027-02-03', weeks: 4, room: ROOMS[2]!, tutor: TUTORS[0]!, max: 10, students: 2 },
  { id: 206, course: COURSES[4]!, code: '5', start: '2027-02-09', weeks: 8, room: ROOMS[3]!, tutor: TUTORS[1]!, max: 18, students: 12 },
  { id: 207, course: COURSES[5]!, code: '9', start: '2027-01-19', weeks: 2, room: ROOMS[3]!, tutor: TUTORS[1]!, max: 14, students: 0, cancelled: true }
];

const at = (day: string, hour: number, plusDays = 0) => {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + plusDays);
  date.setUTCHours(hour - 11);
  return date.toISOString();
};
const classEnd = (item: PreviewClass) => at(item.start, 21, (item.weeks - 1) * 7);
const uniqueCode = (item: PreviewClass) => `${item.course.code}-${item.code}`;

interface PreviewEnrolment { id: number; item: PreviewClass; person: typeof PEOPLE[number]; invoice: number; paid: boolean }
const ENROLMENTS: PreviewEnrolment[] = [];
CLASSES.forEach((item, classIndex) => {
  for (let n = 0; n < item.students; n++) {
    const id = 300 + ENROLMENTS.length;
    ENROLMENTS.push({ id, item, person: PEOPLE[(n + classIndex * 3) % PEOPLE.length]!, invoice: 1000 + ENROLMENTS.length, paid: (n + classIndex) % 4 !== 0 });
  }
});

const text = (title: string, attribute: string, more: object = {}) => ({ title, attribute, type: 'Text', visible: true, sortable: true, ...more });

const classList: FakeList = {
  columns: [
    text('Course', 'course.name'), text('Code', 'uniqueCode', { sortable: false }), text('Starts', 'startDateTime', { type: 'Datetime' }), text('Ends', 'endDateTime', { type: 'Datetime' }),
    text('Sessions', 'sessionsCount', { sortable: false }), text('Fee', 'feeIncGst', { type: 'Money', sortable: false }), text('Tutors', 'tutorsAbridged', { sortable: false }), text('Site', 'room.site.name'),
    text('Enrolments', 'validEnrolmentCount', { sortable: false }), text('Vacancies', 'placesLeft', { sortable: false }), text('Cancelled', 'isCancelled', { type: 'Boolean', visible: false, system: true })
  ],
  rows: CLASSES.map(item => ({
    id: String(item.id),
    values: [item.course.name, uniqueCode(item), at(item.start, 18), classEnd(item), String(item.weeks), String(item.course.fee), item.tutor.name, roomSite(item.room), String(item.students), String(item.max - item.students), String(Boolean(item.cancelled))],
    refs: { 'course.id': String(item.course.id), 'room.id': String(item.room.id), 'room.site.id': String(item.room.siteId) }
  }))
};

const enrolmentList: FakeList = {
  columns: [text('Source', 'source'), text('Student', 'student.contact.fullName'), text('Class', 'courseClass.uniqueCode', { sortable: false }), text('Course', 'courseClass.course.name'), text('Status', 'displayStatus'), text('Enrolled', 'createdOn', { type: 'Datetime' })],
  rows: ENROLMENTS.map(row => ({
    id: String(row.id), values: [row.id % 3 === 0 ? 'office' : 'web', row.person.name, uniqueCode(row.item), row.item.course.name, row.item.cancelled ? 'Cancelled' : 'Active', at(row.item.start, 10, -20 - (row.id % 9))],
    refs: { 'courseClass.id': String(row.item.id), 'student.contact.id': String(row.person.id) }
  }))
};

const invoiceList: FakeList = {
  columns: [text('Invoice number', 'invoiceNumber'), text('Type', 'type', { sortable: false }), text('Name', 'contact.fullName'), text('Date', 'invoiceDate', { type: 'Date' }), text('Total', 'totalIncTax', { type: 'Money' }), text('Owing', 'amountOwing', { type: 'Money' })],
  rows: ENROLMENTS.map(row => ({
    id: String(row.invoice), values: [String(row.invoice), 'Invoice', row.person.name, at(row.item.start, 10, -20 - (row.id % 9)).slice(0, 10), String(row.item.course.fee), String(row.paid ? 0 : row.item.course.fee)],
    refs: { 'contact.id': String(row.person.id) }
  }))
};

const PAYMENTS = ENROLMENTS.filter(row => row.paid).map((row, index) => ({ id: 2000 + index, row }));
const paymentList: FakeList = {
  columns: [text('Payer', 'payer.fullName'), text('Method', 'paymentMethod.name'), text('Status', 'status'), text('Amount', 'amount', { type: 'Money' }), text('Paid', 'paymentDate', { type: 'Date' }), text('Source', 'source')],
  rows: PAYMENTS.map(({ id, row }) => ({ id: String(id), values: [row.person.name, id % 5 === 0 ? 'EFTPOS' : 'Credit card', 'Success', String(row.item.course.fee), at(row.item.start, 10, -19 - (row.id % 9)).slice(0, 10), row.id % 3 === 0 ? 'office' : 'web'] }))
};

const contactRows = [
  ...PEOPLE.map(person => ({ id: String(person.id), values: [person.last, person.first, `${person.first.toLowerCase()}@example.test`, 'Student'] })),
  ...TUTORS.map(person => ({ id: String(person.id), values: [person.last, person.first, `${person.first.toLowerCase()}@example.test`, 'Tutor'] })),
  { id: String(COMPANY.id), values: [COMPANY.name, null, 'training@example.test', 'Company'] }
];
const contactList: FakeList = { columns: [text('Last name', 'lastName'), text('First name', 'firstName'), text('Email', 'email'), text('Kind', 'contactType', { sortable: false })], rows: contactRows };

const courseList: FakeList = {
  columns: [text('Name', 'name'), text('Code', 'code'), text('Type', 'dataCollectionRuleName', { sortable: false }), text('Current classes', 'currentClassesCount', { sortable: false }), text('Enrolment', 'enrolmentType', { sortable: false })],
  rows: COURSES.map(course => ({ id: String(course.id), values: [course.name, course.code, course.vet ? 'Accredited' : 'Short course', String(CLASSES.filter(item => item.course === course && !item.cancelled).length), course.byApplication ? 'By application' : 'Open'] }))
};

const APPLICATIONS = [
  { id: 1, person: PEOPLE[2]!, status: 'New', fee: null as number | null, enrolBy: null as string | null, reason: null as string | null },
  { id: 2, person: PEOPLE[5]!, status: 'New', fee: null, enrolBy: null, reason: null },
  { id: 3, person: PEOPLE[8]!, status: 'Offered', fee: 0, enrolBy: '2027-02-01', reason: 'Eligible for a funded place' },
  { id: 4, person: PEOPLE[11]!, status: 'Accepted', fee: 0, enrolBy: '2027-01-20', reason: 'Eligible for a funded place' },
  { id: 5, person: PEOPLE[12]!, status: 'Rejected', fee: null, enrolBy: null, reason: 'Did not meet the entry requirements' }
];
const applicationList: FakeList = {
  columns: [text('Source', 'source'), text('Student', 'student.contact.fullName'), text('Course', 'course.name'), text('Applied', 'createdOn', { type: 'Datetime' }), text('Status', 'displayStatus'), text('Fee offered', 'feeOverride', { type: 'Money', sortable: false })],
  rows: APPLICATIONS.map(item => ({ id: String(item.id), values: ['web', item.person.name, COURSES[1]!.name, at('2026-11-20', 10, item.id * 3), item.status, item.fee === null ? null : String(item.fee)], refs: { 'course.id': '2', 'student.contact.id': String(item.person.id) } }))
};

const WAITING = [{ id: 1, person: PEOPLE[3]!, course: COURSES[2]!, count: 1, note: 'Any Saturday' }, { id: 2, person: PEOPLE[6]!, course: COURSES[2]!, count: 2, note: null }, { id: 3, person: PEOPLE[9]!, course: COURSES[0]!, count: 1, note: 'Evenings only' }];
const waitingList: FakeList = {
  columns: [text('Asked', 'createdOn', { type: 'Datetime' }), text('Student', 'student.contact.fullName'), text('Course', 'course.name'), text('Course code', 'course.code'), text('Note', 'studentNotes', { sortable: false })],
  rows: WAITING.map(item => ({ id: String(item.id), values: [at('2026-11-28', 14, item.id), item.person.name, item.course.name, item.course.code, item.note], refs: { 'course.id': String(item.course.id) } }))
};

const siteList: FakeList = { columns: [text('Name', 'name'), text('Suburb', 'suburb'), text('Postcode', 'postcode')], rows: [{ id: '1', values: [SITE.name, 'Riverbend', '3999'] }, { id: '2', values: ['Online', null, null] }] };
const roomList: FakeList = {
  columns: [text('Name', 'name'), text('Site', 'site.name'), text('Seats', 'seatedCapacity')],
  rows: ROOMS.map(room => ({ id: String(room.id), values: [room.name, roomSite(room), String(room.seatedCapacity)], refs: { 'site.id': String(room.siteId) } }))
};

const empty: FakeList = { columns: [text('Name', 'name')], rows: [] };
const records: Record<string, FakeList> = {
  ...Object.fromEntries([...new Set(Object.values(LIST_ENTITY))].map(entity => [entity, empty])),
  CourseClass: classList, Enrolment: enrolmentList, AbstractInvoice: invoiceList, PaymentIn: paymentList, Contact: contactList, Course: courseList,
  Application: applicationList, WaitingList: waitingList, Site: siteList, Room: roomList
};

const sessionsOf = (item: PreviewClass) => Array.from({ length: item.weeks }, (_, week) => ({
  id: item.id * 10 + week, name: item.course.name, start: at(item.start, 18, week * 7), end: at(item.start, 21, week * 7), room: item.room.name, site: roomSite(item.room), tutors: [item.tutor.name]
}));
const held = (item: PreviewClass) => new Date(classEnd(item)) < new Date('2026-12-05T00:00:00.000Z');
const MARKS = ['Attended', 'Attended', 'Attended', 'Absent without reason', 'Attended', 'Absent with reason'];

const classes: NonNullable<FakeServer['classes']> = Object.fromEntries(CLASSES.map(item => {
  const enrolled = ENROLMENTS.filter(row => row.item === item);
  const sessions = sessionsOf(item);
  return [String(item.id), {
    record: {
      id: item.id, code: item.code, courseId: item.course.id, courseCode: item.course.code, courseName: item.course.name, startDateTime: at(item.start, 18), endDateTime: classEnd(item),
      type: 'With Sessions', deliveryMode: item.room.siteId === 2 ? 'Online' : 'Classroom', fundingSource: item.course.vet ? 'State - specific' : 'Domestic full fee paying student',
      isActive: !item.cancelled, isCancelled: Boolean(item.cancelled), isShownOnWeb: !item.cancelled, isTraineeship: false,
      minimumPlaces: Math.ceil(item.max / 2), maximumPlaces: item.max, budgetedPlaces: item.max - 2,
      successAndQueuedEnrolmentsCount: item.students, canceledEnrolmentsCount: item.cancelled ? 3 : 0, failedEnrolmentsCount: 0, enrolmentsToProfitLeftCount: Math.max(0, Math.ceil(item.max / 2) - item.students),
      feeExcludeGST: item.course.fee, deposit: null, censusDate: null, nominalHours: item.course.vet ? item.course.hours : null, classroomHours: item.weeks * 3,
      allOutcomesCount: item.course.vet ? item.students : 0, inProgressOutcomesCount: item.course.vet ? item.students : 0, passOutcomesCount: 0, failedOutcomesCount: 0, withdrawnOutcomesCount: 0, otherOutcomesCount: 0
    },
    sessions,
    tutors: [{ id: item.id, tutorName: item.tutor.name, roleName: 'Tutor', confirmedOn: held(item) ? at(item.start, 9, -14) : null, isInPublicity: true }],
    costs: [
      { id: item.id * 10, description: 'Student enrolment fee', flowType: 'Income', repetitionType: 'Per enrolment', perUnitAmountExTax: item.course.fee, actualAmount: item.course.fee * item.students, contactName: null },
      { id: item.id * 10 + 1, description: 'Tutor pay', flowType: 'Wages', repetitionType: 'Per session', perUnitAmountExTax: 180, actualAmount: 180 * item.weeks, contactName: item.tutor.name }
    ],
    attendance: held(item) ? enrolled.flatMap((row, person) => sessions.map((session, week) => ({ id: row.id * 10 + week, sessionId: session.id, contactId: row.person.id, contactName: row.person.name, attendanceType: MARKS[(person + week * 2) % MARKS.length], note: null }))) : [],
    assessments: item.course.vet ? [{ id: item.id, assessmentId: item.course.id, assessmentCode: 'A1', assessmentName: `${item.course.name} practical`, releaseDate: null, dueDate: classEnd(item), contactIds: [], moduleIds: [], submissions: enrolled.slice(0, 2).map(row => ({ id: row.id, studentName: row.person.name, submittedOn: classEnd(item).slice(0, 10), markedOn: null, grade: null })) }] : [],
    plan: item.course.vet ? [{ moduleId: item.course.id, moduleName: item.course.code === 'FA' ? 'HLTAID011' : 'CHCCOM005', moduleTitle: item.course.code === 'FA' ? 'Provide First Aid' : 'Communicate and work in health or community services', sessionIds: sessions.map(session => session.id), assessmentIds: [item.id] }] : []
  }];
}));

const owing = (person: { id: number }) => ENROLMENTS.filter(row => row.person.id === person.id);
const single: NonNullable<FakeServer['single']> = {
  course: Object.fromEntries(COURSES.map(course => {
    const own = CLASSES.filter(item => item.course === course);
    return [String(course.id), {
      id: course.id, name: course.name, code: course.code, status: 'Enabled and visible online', enrolmentType: course.byApplication ? 'Enrolment by application' : 'Open enrolment', allowWaitingLists: true,
      isVET: course.vet, isTraineeship: false, qualNationalCode: null, qualTitle: null, qualLevel: null, fieldOfEducation: null, reportableHours: course.hours,
      currentClassesCount: 0, futureClasseCount: own.filter(item => !held(item) && !item.cancelled).length, selfPacedclassesCount: 0, unscheduledClasseCount: 0, passedClasseCount: own.filter(held).length,
      cancelledClassesCount: own.filter(item => item.cancelled).length, hybridClassesCount: 0, studentWaitingListCount: WAITING.filter(item => item.course === course).length,
      modules: course.vet ? [{ id: course.id, nationalCode: course.code === 'FA' ? 'HLTAID011' : 'CHCCOM005', title: course.code === 'FA' ? 'Provide First Aid' : 'Communicate and work in health or community services' }] : []
    }];
  })),
  contact: Object.fromEntries([
    ...PEOPLE.map(person => [String(person.id), {
      id: person.id, isCompany: false, firstName: person.first, lastName: person.last, middleName: null, email: `${person.first.toLowerCase()}@example.test`, mobilePhone: '0400 000 000', homePhone: null, workPhone: null,
      street: `${person.id} River Road`, suburb: 'Riverbend', state: 'VIC', postcode: '3999', birthDate: '1990-01-01', allowEmail: true, allowSms: true, allowPost: false,
      student: { studentNumber: person.studentNumber }, tutor: null,
      financialData: owing(person).map(row => ({ relatedEntityId: row.invoice, type: 'Invoice', description: null, date: at(row.item.start, 10, -20).slice(0, 10), referenceNumber: String(row.invoice), status: 'Success', owing: row.paid ? 0 : row.item.course.fee, amount: row.item.course.fee, balance: row.paid ? 0 : row.item.course.fee }))
    }] as const),
    ...TUTORS.map(person => [String(person.id), { id: person.id, isCompany: false, firstName: person.first, lastName: person.last, middleName: null, email: `${person.first.toLowerCase()}@example.test`, mobilePhone: '0400 000 001', homePhone: null, workPhone: null, street: null, suburb: 'Riverbend', state: 'VIC', postcode: '3999', birthDate: null, allowEmail: true, allowSms: true, allowPost: false, student: null, tutor: {}, financialData: [] }] as const),
    [String(COMPANY.id), { id: COMPANY.id, isCompany: true, firstName: null, lastName: COMPANY.name, middleName: null, email: 'training@example.test', mobilePhone: null, homePhone: null, workPhone: '03 5550 0000', street: '2 Harbour St', suburb: 'Riverbend', state: 'VIC', postcode: '3999', birthDate: null, allowEmail: true, allowSms: false, allowPost: true, student: null, tutor: null, financialData: [] }] as const
  ]),
  enrolment: Object.fromEntries(ENROLMENTS.map(row => [String(row.id), {
    id: row.id, studentContactId: row.person.id, studentName: row.person.name, courseClassId: row.item.id, courseClassName: `${row.item.course.name} ${uniqueCode(row.item)}`, status: row.item.cancelled ? 'Cancelled' : 'Active',
    displayStatus: row.item.cancelled ? 'Cancelled' : 'Active', confirmationStatus: 'Sent', source: row.id % 3 === 0 ? 'office' : 'web', fundingSource: row.item.course.vet ? 'State - specific' : null, studyReason: null,
    attendanceType: null, invoicesCount: 1, outcomesCount: row.item.course.vet ? 1 : 0, createdOn: at(row.item.start, 10, -20 - (row.id % 9))
  }])),
  invoice: Object.fromEntries(ENROLMENTS.map(row => [String(row.invoice), {
    id: row.invoice, type: 'Invoice', contactId: row.person.id, contactName: row.person.name, invoiceNumber: row.invoice, quoteNumber: null, customerReference: null, invoiceDate: at(row.item.start, 10, -20 - (row.id % 9)).slice(0, 10),
    dateDue: at(row.item.start, 10, -6).slice(0, 10), overdue: 0, total: row.item.course.fee, amountOwing: row.paid ? 0 : row.item.course.fee, source: row.id % 3 === 0 ? 'office' : 'web', createdByUser: 'Alex Nguyen',
    invoiceLines: [{ id: row.invoice, title: row.item.course.name, description: uniqueCode(row.item), quantity: 1, priceEachExTax: row.item.course.fee, discountEachExTax: 0, taxEach: 0, finalPriceToPayIncTax: row.item.course.fee, courseClassId: row.item.id, courseName: row.item.course.name, courseCode: row.item.course.code }],
    paymentPlans: []
  }])),
  paymentIn: Object.fromEntries(PAYMENTS.map(({ id, row }) => [String(id), {
    id, payerId: row.person.id, payerName: row.person.name, paymentInType: id % 5 === 0 ? 'EFTPOS' : 'Credit card', status: 'Success', amount: row.item.course.fee, accountInName: 'Deposited funds', source: row.id % 3 === 0 ? 'office' : 'web',
    datePayed: at(row.item.start, 10, -19 - (row.id % 9)).slice(0, 10), dateBanked: id % 2 === 0 ? at(row.item.start, 10, -18).slice(0, 10) : null, createdBy: 'Alex Nguyen', administrationCenterName: SITE.name,
    invoices: [{ id: row.invoice, dateDue: at(row.item.start, 10, -6).slice(0, 10), invoiceNumber: row.invoice, amountOwing: 0, amount: row.item.course.fee }]
  }])),
  application: Object.fromEntries(APPLICATIONS.map(item => [String(item.id), { id: item.id, contactId: item.person.id, studentName: item.person.name, courseId: 2, courseName: COURSES[1]!.name, applicationDate: at('2026-11-20', 10, item.id * 3).slice(0, 10), status: item.status, source: 'web', feeOverride: item.fee, enrolBy: item.enrolBy, createdBy: null, reason: item.reason, createdOn: at('2026-11-20', 10, item.id * 3) }])),
  waitingList: Object.fromEntries(WAITING.map(item => [String(item.id), { id: item.id, contactId: item.person.id, studentName: item.person.name, courseId: item.course.id, courseName: item.course.name, studentCount: item.count, studentNotes: item.note, privateNotes: null, createdOn: at('2026-11-28', 14, item.id) }])),
  room: Object.fromEntries(ROOMS.map(room => [String(room.id), { ...room, directions: room.id === 1 ? 'Second door past reception' : null, facilities: room.id === 1 ? 'Two espresso machines, sinks, 16 stools' : null, virtualRoomUrl: room.siteId === 2 ? 'https://example.test/room' : null }])),
  site: {
    '1': { id: 1, name: SITE.name, isAdministrationCentre: true, isVirtual: false, isShownOnWeb: true, street: '10 River Road', suburb: 'Riverbend', state: 'VIC', postcode: '3999', country: { name: 'Australia' }, timezone: 'Australia/Melbourne', drivingDirections: 'Parking is behind the main building.', publicTransportDirections: 'Bus 2 from the station stops at the gate.', specialInstructions: null, rooms: ROOMS.filter(room => room.siteId === 1) },
    '2': { id: 2, name: 'Online', isAdministrationCentre: false, isVirtual: true, isShownOnWeb: true, street: null, suburb: null, state: null, postcode: null, country: null, timezone: 'Australia/Melbourne', drivingDirections: null, publicTransportDirections: null, specialInstructions: null, rooms: ROOMS.filter(room => room.siteId === 2) }
  }
};

export const PREVIEW_SERVER: FakeServer = { session: 'in', user: { firstName: 'Alex', lastName: 'Nguyen' }, records, classes, single };
