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
  { id: 207, course: COURSES[5]!, code: '9', start: '2027-01-19', weeks: 2, room: ROOMS[3]!, tutor: TUTORS[1]!, max: 14, students: 0, cancelled: true },
  { id: 208, course: COURSES[3]!, code: '6', start: '2026-12-16', weeks: 4, room: ROOMS[2]!, tutor: TUTORS[0]!, max: 10, students: 3 },
  { id: 209, course: COURSES[2]!, code: '13', start: '2026-11-14', weeks: 1, room: ROOMS[1]!, tutor: TUTORS[1]!, max: 16, students: 8 }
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
    text('Enrolments', 'validEnrolmentCount', { sortable: false }), text('Vacancies', 'placesLeft', { sortable: false }), text('Cancelled', 'isCancelled', { type: 'Boolean', visible: false, system: true }),
    text('Course id', 'course.id', { visible: false, system: true }), text('Waiting lists', 'course.allowWaitingLists', { type: 'Boolean', visible: false, system: true })
  ],
  rows: CLASSES.map(item => ({
    id: String(item.id),
    values: [item.course.name, uniqueCode(item), at(item.start, 18), classEnd(item), String(item.weeks), String(item.course.fee), item.tutor.name, roomSite(item.room), String(item.students), String(item.max - item.students), String(Boolean(item.cancelled)), String(item.course.id), 'true'],
    refs: { 'course.id': String(item.course.id), 'room.id': String(item.room.id), 'room.site.id': String(item.room.siteId) },
    more: { maximumPlaces: String(item.max), minimumPlaces: String(Math.ceil(item.max / 2)), isShownOnWeb: String(!item.cancelled) }
  }))
};

const enrolmentList: FakeList = {
  columns: [text('Source', 'source'), text('Student', 'student.contact.fullName'), text('Class', 'courseClass.uniqueCode', { sortable: false }), text('Course', 'courseClass.course.name'), text('Status', 'displayStatus'), text('Enrolled', 'createdOn', { type: 'Datetime' })],
  rows: ENROLMENTS.map(row => ({
    id: String(row.id), values: [row.id % 3 === 0 ? 'office' : 'web', row.person.name, uniqueCode(row.item), row.item.course.name, row.item.cancelled ? 'Cancelled' : 'Active', at(row.item.start, 10, -20 - (row.id % 9))],
    refs: { 'courseClass.id': String(row.item.id), 'student.contact.id': String(row.person.id) },
    more: { status: row.item.cancelled ? 'CANCELLED' : row.id % 11 === 0 ? 'IN_TRANSACTION' : 'SUCCESS' }
  }))
};

const invoiceList: FakeList = {
  columns: [text('Invoice number', 'invoiceNumber'), text('Type', 'type', { sortable: false }), text('Name', 'contact.fullName'), text('Date', 'invoiceDate', { type: 'Date' }), text('Total', 'totalIncTax', { type: 'Money' }), text('Owing', 'amountOwing', { type: 'Money' })],
  rows: ENROLMENTS.map(row => ({
    id: String(row.invoice), values: [String(row.invoice), 'Invoice', row.person.name, at(row.item.start, 10, -20 - (row.id % 9)).slice(0, 10), String(row.item.course.fee), String(row.paid ? 0 : row.item.course.fee)],
    refs: { 'contact.id': String(row.person.id) },
    more: { dateDue: at(row.item.start, 10, -6 - (row.id % 9)).slice(0, 10), overdue: row.paid || row.item.start > '2026-12-20' ? '0' : String(row.item.course.fee) }
  }))
};

const PAYMENTS = ENROLMENTS.filter(row => row.paid).map((row, index) => ({ id: 2000 + index, row }));
const paymentList: FakeList = {
  columns: [text('Payer', 'payer.fullName'), text('Method', 'paymentMethod.name'), text('Status', 'status'), text('Amount', 'amount', { type: 'Money' }), text('Paid', 'paymentDate', { type: 'Date' }), text('Source', 'source')],
  rows: PAYMENTS.map(({ id, row }) => ({ id: String(id), values: [row.person.name, id % 5 === 0 ? 'EFTPOS' : 'Credit card', 'Success', String(row.item.course.fee), at(row.item.start, 10, -19 - (row.id % 9)).slice(0, 10), row.id % 3 === 0 ? 'office' : 'web'] }))
};

// Invented tags for contacts, as a college might set them up: two groups, each with a colour per tag.
const COURSE_TAGS = [
  { id: 300, name: 'Study mode', type: 'Tag', requirements: [{ type: 'Course', mandatory: false, limitToOneTag: true }, { type: 'CourseClass', mandatory: false, limitToOneTag: true }], childTags: [{ id: 301, name: 'On campus' }, { id: 302, name: 'Online' }, { id: 303, name: 'Workplace' }] },
  { id: 310, name: 'Department', type: 'Tag', requirements: [{ type: 'Course', mandatory: false, limitToOneTag: false }, { type: 'CourseClass', mandatory: false, limitToOneTag: false }], childTags: [{ id: 311, name: 'Hospitality', childTags: [{ id: 312, name: 'Coffee' }] }, { id: 313, name: 'Community services' }, { id: 314, name: 'Business' }, { id: 315, name: 'Leisure' }] }
];
const CONTACT_TAGS = [
  { id: 900, name: 'Funding', type: 'Tag', color: null, childTags: [
    { id: 901, name: 'Skills First', type: 'Tag', color: '1f6fa8', childTags: [] },
    { id: 902, name: 'Fee for service', type: 'Tag', color: '7a3e9d', childTags: [] }
  ] },
  { id: 910, name: 'Follow up', type: 'Tag', color: null, childTags: [
    { id: 911, name: 'Call back', type: 'Tag', color: 'c3352a', childTags: [] },
    { id: 912, name: 'Prefers email', type: 'Tag', color: '0e7a5f', childTags: [] }
  ] }
];
const COLOUR_OF: Record<number, string> = { 901: '1f6fa8', 902: '7a3e9d', 911: 'c3352a', 912: '0e7a5f' };
// Which invented contacts carry which tags.
const TAGGED: Record<string, readonly string[]> = {
  '901': PEOPLE.filter((_, index) => index % 2 === 0).map(person => String(person.id)),
  '902': PEOPLE.filter((_, index) => index % 2 === 1).map(person => String(person.id)),
  '911': [PEOPLE[1], PEOPLE[4], PEOPLE[9]].map(person => String(person!.id)),
  '912': [PEOPLE[0], PEOPLE[6], PEOPLE[11], TUTORS[0]].map(person => String(person!.id))
};
const tagColoursOf = (id: number): string => `[${Object.entries(TAGGED).filter(([, ids]) => ids.includes(String(id))).map(([tag]) => COLOUR_OF[Number(tag)]).join(', ')}]`;
const SAVED_CONTACT_FILTERS = [{ id: 1, name: 'Gippsland postcodes', entity: 'Contact', expression: 'postcode in ("3840", "3844", "3870")', showForCurrentOnly: false }];

const contactRows = [
  ...PEOPLE.map(person => ({ id: String(person.id), values: [person.last, person.first, `${person.first.toLowerCase()}@example.test`, 'Student', tagColoursOf(person.id)], more: { isStudent: 'true', isTutor: 'false', isCompany: 'false', mobilePhone: `0400 555 ${String(200 + person.id % 100).padStart(3, '0')}`, suburb: 'Morwell' } })),
  ...TUTORS.map(person => ({ id: String(person.id), values: [person.last, person.first, `${person.first.toLowerCase()}@example.test`, 'Tutor', tagColoursOf(person.id)], more: { isStudent: 'false', isTutor: 'true', isCompany: 'false', suburb: 'Traralgon' } })),
  { id: String(COMPANY.id), values: [COMPANY.name, null, 'training@example.test', 'Company', '[]'], more: { isCompany: 'true', suburb: 'Sale' } }
];
const contactList: FakeList = {
  columns: [text('Last name', 'lastName'), text('First name', 'firstName'), text('Email', 'email'), text('Kind', 'contactType', { sortable: false }), text('Tags', 'tagColors', { type: 'Tags', sortable: false })],
  rows: contactRows,
  tagged: TAGGED,
  selects: {
    'isCompany == true': [String(COMPANY.id)],
    'isStudent == true': PEOPLE.map(person => String(person.id)),
    'studentEnrolments.status == SUCCESS': PEOPLE.map(person => String(person.id)),
    'isTutor == true': TUTORS.map(person => String(person.id)),
    'tutorCourseClass.isCancelled != true': TUTORS.map(person => String(person.id)),
    'postcode in ("3840"': PEOPLE.filter((_, index) => index % 3 === 0).map(person => String(person.id))
  }
};

const courseList: FakeList = {
  columns: [text('Name', 'name'), text('Code', 'code'), text('Type', 'dataCollectionRuleName', { sortable: false }), text('Current classes', 'currentClassesCount', { sortable: false }), text('Enrolment', 'enrolmentType', { sortable: false })],
  rows: COURSES.map((course, index) => ({ id: String(course.id), values: [course.name, course.code, course.vet ? 'Accredited' : 'Short course', String(CLASSES.filter(item => item.course === course && !item.cancelled).length), course.byApplication ? 'By application' : 'Open'], more: { currentlyOffered: String(index !== 5), isShownOnWeb: String(index % 3 !== 2), isVET: String(Boolean(course.vet)) } }))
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
      id: course.id, tags: [301, course.vet ? 313 : 315], name: course.name, code: course.code, status: 'Enabled and visible online', enrolmentType: course.byApplication ? 'Enrolment by application' : 'Open enrolment', allowWaitingLists: true,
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

// Training and finance records for the preview.
const VET_ENROLMENTS = ENROLMENTS.filter(row => row.item.course.vet);
const unitOf = (course: typeof COURSES[number]) => course.code === 'FA' ? { id: 3, code: 'HLTAID011', title: 'Provide First Aid' } : { id: 2, code: 'CHCCOM005', title: 'Communicate and work in health or community services' };
const outcomeStatus = (row: PreviewEnrolment) => held(row.item) ? (row.id % 5 === 0 ? 'Competency not achieved/fail (30)' : 'Competency achieved/pass (20)') : 'Not set';
const outcomeList: FakeList = {
  columns: [text('Student', 'enrolment.student.contact.fullName'), text('Unit', 'module.nationalCode'), text('Title', 'module.title'), text('Status', 'status'), text('Ends', 'endDate', { type: 'Date' })],
  rows: VET_ENROLMENTS.map(row => ({ id: String(4000 + row.id), values: [row.person.name, unitOf(row.item.course).code, unitOf(row.item.course).title, outcomeStatus(row), classEnd(row.item).slice(0, 10)], refs: { 'module.id': String(unitOf(row.item.course).id), 'enrolment.id': String(row.id) } }))
};
const ACCOUNTS = [{ id: 1, code: '11100', name: 'Deposited funds', type: 'asset' }, { id: 2, code: '11500', name: 'Trade debtors', type: 'asset' }, { id: 3, code: '41000', name: 'Student enrolments', type: 'income' }, { id: 4, code: '21000', name: 'GST', type: 'liability' }];
const accountList: FakeList = { columns: [text('Code', 'accountCode'), text('Description', 'description'), text('Type', 'type'), text('Enabled', 'isEnabled', { type: 'Boolean' })], rows: ACCOUNTS.map(account => ({ id: String(account.id), values: [account.code, account.name, account.type, 'true'] })) };
const transactionList: FakeList = {
  columns: [text('Date', 'transactionDate', { type: 'Date' }), text('Account', 'account.accountCode'), text('Description', 'account.description'), text('Amount', 'amount', { type: 'Money' })],
  rows: PAYMENTS.slice(0, 24).flatMap(({ id, row }) => [1, 2].map(account => ({ id: String(id * 10 + account), values: [at(row.item.start, 10, -19 - (row.id % 9)).slice(0, 10), ACCOUNTS[account - 1]!.code, ACCOUNTS[account - 1]!.name, String(account === 1 ? row.item.course.fee : -row.item.course.fee)], refs: { 'account.id': String(account) } })))
};
const BANKED = PAYMENTS.filter(({ id }) => id % 2 === 0).slice(0, 8);
const bankingList: FakeList = { columns: [text('Settled', 'settlementDate', { type: 'Date' }), text('Site', 'adminSite.name'), text('Reconciled', 'reconciledStatus', { sortable: false }), text('Total', 'total', { type: 'Money', sortable: false })], rows: [{ id: '1', values: ['2026-12-01', SITE.name, 'Partially', String(BANKED.reduce((sum, { row }) => sum + row.item.course.fee, 0))] }] };
const messageList: FakeList = { columns: [text('Subject', 'emailSubject'), text('To', 'contact.fullName'), text('Created', 'createdOn', { type: 'Datetime' })], rows: [
  ...PEOPLE.slice(0, 6).map((person, index) => ({ id: String(index + 1), values: ['Your class starts soon', person.name, at('2026-12-01', 9, 0)], more: { type: 'email', status: index === 4 ? 'failed' : 'sent', creatorKey: 'class-reminder' }, refs: { 'contact.id': String(person.id) } })),
  ...PEOPLE.slice(0, 3).map((person, index) => ({ id: String(index + 20), values: ['Your enrolment is confirmed', person.name, at('2026-11-12', 14 + index * 2, 0)], more: { type: 'email', status: 'sent', creatorKey: 'enrolment-confirmation' }, refs: { 'contact.id': String(person.id) } })),
  ...PEOPLE.slice(0, 2).map((person, index) => ({ id: String(index + 30), values: ['Invoice reminder', person.name, at('2026-11-26', 10, 0)], more: { type: 'sms', status: 'sent', creatorKey: 'invoice-reminder' }, refs: { 'contact.id': String(person.id) } }))
] };
const SALES = [PEOPLE[0]!, PEOPLE[4]!, PEOPLE[7]!];
Object.assign(records, {
  Outcome: outcomeList, Account: accountList, AccountTransaction: transactionList, Banking: bankingList, Message: messageList,
  Qualification: { columns: [text('Code', 'nationalCode'), text('Title', 'title'), text('Level', 'level')], rows: [{ id: '1', values: ['CHC33021', 'Certificate III in Individual Support', 'Certificate III'] }] },
  Module: { columns: [text('Code', 'nationalCode'), text('Title', 'title')], rows: [{ id: '2', values: ['CHCCOM005', 'Communicate and work in health or community services'] }, { id: '3', values: ['HLTAID011', 'Provide First Aid'] }] },
  VoucherProduct: { columns: [text('Name', 'name'), text('SKU', 'sku'), text('Price', 'priceExTax', { type: 'Money' }), text('Sold', 'soldVouchersCount', { sortable: false })], rows: [{ id: '1', values: ['Gift voucher $50', 'GV50', '50', String(SALES.length)] }] },
  ProductItem: { columns: [text('Item', 'product.name'), text('Bought by', 'contact.fullName'), text('Bought', 'createdOn', { type: 'Date' }), text('Status', 'displayStatus')], rows: SALES.map((person, index) => ({ id: String(index + 1), values: ['Gift voucher $50', person.name, '2026-11-26', 'Active'], refs: { 'product.id': '1' } })) },
  CorporatePass: { columns: [text('Contact', 'contact.fullName'), text('Expires', 'expiryDate', { type: 'Date' })], rows: [{ id: '1', values: [COMPANY.name, null] }] },
  PaymentOut: { columns: [text('Payee', 'payee.fullName'), text('Method', 'paymentMethod.name'), text('Status', 'status'), text('Amount', 'amount', { type: 'Money' })], rows: [{ id: '1', values: [PEOPLE[1]!.name, 'Credit card', 'Success', '95'] }] }
} satisfies Record<string, FakeList>);
Object.assign(single, {
  outcome: Object.fromEntries(VET_ENROLMENTS.map(row => [String(4000 + row.id), { id: 4000 + row.id, contactId: row.person.id, enrolmentId: row.id, studentName: row.person.name, moduleId: unitOf(row.item.course).id, moduleCode: unitOf(row.item.course).code, startDateOverridden: false, endDateOverridden: false, actualStartDate: row.item.start, actualEndDate: classEnd(row.item).slice(0, 10), hoursAttended: held(row.item) ? row.item.course.hours : 0, printed: false, moduleName: unitOf(row.item.course).title, startDate: row.item.start, endDate: classEnd(row.item).slice(0, 10), reportableHours: row.item.course.hours, deliveryMode: 'Classroom', fundingSource: 'State - specific', status: outcomeStatus(row), progression: held(row.item) ? { futureTimetable: 0, notMarked: 0, absent: 0, attended: row.item.weeks, notReleased: 0, released: 0, submitted: 1, marked: 1 } : { futureTimetable: row.item.weeks, notMarked: 0, absent: 0, attended: 0 }, isPriorLearning: false, hasCertificate: held(row.item) && row.id % 5 !== 0 }])),
  account: Object.fromEntries(ACCOUNTS.map(account => [String(account.id), { id: account.id, accountCode: account.code, description: account.name, isEnabled: true, type: account.type, isDefaultAccount: account.id < 3 }])),
  accountTransaction: Object.fromEntries(PAYMENTS.slice(0, 24).flatMap(({ id, row }) => [1, 2].map(account => [String(id * 10 + account), { id: id * 10 + account, fromAccount: account, toAccount: account === 1 ? 2 : 1, amount: row.item.course.fee, transactionDate: at(row.item.start, 10, -19 - (row.id % 9)).slice(0, 10) }]))),
  banking: { '1': { id: 1, settlementDate: '2026-12-01', adminSite: SITE.name, createdBy: 'Alex Nguyen', reconciledStatus: 'Partially', payments: BANKED.map(({ id, row }, index) => ({ id, contactId: row.person.id, contactName: row.person.name, paymentTypeName: 'Payment in', paymentMethodName: id % 5 === 0 ? 'EFTPOS' : 'Credit card', amount: row.item.course.fee, paymentDate: '2026-11-30', reconciled: index < 5 })) } },
  message: Object.fromEntries(PEOPLE.slice(0, 6).map((person, index) => [String(index + 1), { id: index + 1, contactId: person.id, sentToContactFullname: person.name, subject: 'Your class starts soon', message: `Hi ${person.first},\n\nYour class starts next week. Bring closed shoes and an apron.\n\nRiverbend Community College`, sms: null, postDescription: null, createdOn: at('2026-12-01', 9, index) }])),
  qualification: { '1': { id: 1, type: 'Qualification', nationalCode: 'CHC33021', qualLevel: 'Certificate III', title: 'Certificate III in Individual Support', isOffered: true, fieldOfEducation: '0905', anzsco: '423111', nominalHours: 630 } },
  module: { '2': { id: 2, type: 'Unit of competency', nationalCode: 'CHCCOM005', title: 'Communicate and work in health or community services', isOffered: true, fieldOfEducation: '1203', nominalHours: 30, creditPoints: null }, '3': { id: 3, type: 'Unit of competency', nationalCode: 'HLTAID011', title: 'Provide First Aid', isOffered: true, fieldOfEducation: '0699', nominalHours: 18, creditPoints: null } },
  voucherProduct: { '1': { id: 1, name: 'Gift voucher $50', code: 'GV50', feeExTax: 50, value: 50, expiryDays: 365, maxCoursesRedemption: null, status: 'Can be purchased in office & online', description: 'A gift voucher that can be used for any class.', soldVouchersCount: SALES.length, courses: [] } },
  sales: Object.fromEntries(SALES.map((person, index) => [String(index + 1), { id: index + 1, productId: 1, productType: 'Voucher', productName: 'Gift voucher $50', purchasedById: person.id, purchasedByName: person.name, purchasedOn: '2026-11-26', expiresOn: '2027-11-26', purchasePrice: 50, status: 'Active', valueRemaining: index === 0 ? '$20.00' : '$50.00', payments: [{ id: index + 1, createdOn: at('2026-11-26', 11), source: 'office', invoiceNo: 900 + index, amount: 50 }] }])),
  corporatepass: { '1': { id: 1, contactId: COMPANY.id, contactFullName: COMPANY.name, expiryDate: null, invoiceEmail: 'accounts@example.test', paymentType: 'Invoice', linkedSalables: [{ id: 203, name: 'First Aid', code: 'FA-14', active: true, type: 'Class' }, { id: 204, name: 'First Aid', code: 'FA-15', active: true, type: 'Class' }] } },
  paymentOut: { '1': { id: 1, payeeId: PEOPLE[1]!.id, payeeName: PEOPLE[1]!.name, type: 'Credit card', status: 'Success', amount: 95, datePayed: '2026-12-02', dateBanked: null, createdBy: 'Alex Nguyen', privateNotes: 'Excel Essentials was cancelled.', invoices: [] } }
});

// The last ten record types. Invented, like everything else here.
const FACULTIES = [{ id: 1, name: 'Health and community', code: 'HLT', courses: [COURSES[1]!, COURSES[2]!] }, { id: 2, name: 'Hospitality', code: 'HOSP', courses: [COURSES[0]!] }, { id: 3, name: 'Arts and languages', code: 'ARTS', courses: [COURSES[3]!, COURSES[4]!] }];
const DISCOUNTS = [
  { id: 1, name: 'Early bird', type: 'Percent', percent: 0.1, value: null, code: null, toOffset: -14, text: 'Ten per cent off for enrolling two weeks ahead.' },
  { id: 2, name: 'Concession', type: 'Dollar', percent: null, value: 20, code: null, toOffset: null, text: null },
  { id: 3, name: 'Staff and family', type: 'Percent', percent: 0.25, value: null, code: 'STAFF25', toOffset: null, text: null }
];
const SUBMITTERS = ENROLMENTS.filter(row => row.item.course.code === 'FA').slice(0, 6);
Object.assign(records, {
  Faculty: { columns: [text('Name', 'name'), text('Code', 'code')], rows: FACULTIES.map(item => ({ id: String(item.id), values: [item.name, item.code] })) },
  Discount: { columns: [text('Name', 'name'), text('Takes off', 'discountValue', { sortable: false }), text('Code', 'code')], rows: DISCOUNTS.map(item => ({ id: String(item.id), values: [item.name, item.percent ? `${item.percent * 100}%` : `$${item.value}`, item.code] })) },
  ArticleProduct: { columns: [text('Name', 'name'), text('SKU', 'sku'), text('Price', 'priceExTax', { type: 'Money' })], rows: [{ id: '5', values: ['Barista workbook', 'WBBAR', '25'] }, { id: '6', values: ['First aid kit', 'KITFA', '39'] }] },
  MembershipProduct: { columns: [text('Name', 'name'), text('SKU', 'sku'), text('Price', 'priceExTax', { type: 'Money' })], rows: [{ id: '7', values: ['Riverbend alumni', 'MEMALUM', '50'] }] },
  Assessment: { columns: [text('Code', 'code'), text('Name', 'name')], rows: [{ id: '1', values: ['PRAC01', 'Practical demonstration'] }, { id: '2', values: ['TEST01', 'Written test'] }] },
  AssessmentSubmission: { columns: [text('Student', 'studentName'), text('Task', 'assessmentName'), text('Submitted', 'submittedOn', { type: 'Datetime' }), text('Marked', 'markedOn', { type: 'Datetime' })], rows: SUBMITTERS.map((row, index) => ({ id: String(index + 1), values: [row.person.name, 'Practical demonstration', at('2026-11-28', 10, index), index < 4 ? at('2026-12-01', 14) : null], refs: { 'assessmentClass.assessment.id': '1' } })) },
  Lead: { columns: [text('Contact', 'customer.fullName'), text('Status', 'status'), text('Next action', 'nextActionOn', { type: 'Datetime' })], rows: [{ id: '1', values: [COMPANY.name, 'Open', at('2026-12-09', 10)] }, { id: '2', values: [PEOPLE[11]!.name, 'Open', at('2026-12-08', 9)] }] },
  PriorLearning: { columns: [text('Title', 'title'), text('Student', 'student.contact.fullName')], rows: [{ id: '1', values: ['First aid held from another provider', PEOPLE[2]!.name] }] },
  Certificate: { columns: [text('Student', 'student.contact.fullName'), text('Qualification', 'qualification.title'), text('Awarded', 'awardedOn', { type: 'Date' })], rows: [{ id: '1', values: [PEOPLE[0]!.name, 'Individual Support', '2026-11-20'] }, { id: '2', values: [PEOPLE[2]!.name, 'Individual Support', '2026-11-27'] }] },
  Payslip: { columns: [text('Tutor', 'contact.fullName'), text('Status', 'status'), text('Created', 'createdOn', { type: 'Date' })], rows: TUTORS.map((tutor, index) => ({ id: String(index + 1), values: [tutor.name, index ? 'New' : 'Paid/Exported', '2026-11-30'] })) }
} satisfies Record<string, FakeList>);
(records.Course as FakeList).rows.forEach(row => { const faculty = FACULTIES.find(item => item.courses.some(course => String(course.id) === row.id)); if (faculty) row.refs = { ...row.refs, 'faculty.id': String(faculty.id) }; });
const product = (id: number, name: string, code: string, total: number, more: object = {}) => ({ id, name, code, description: null, feeExTax: Math.round(total / 1.1 * 100) / 100, totalFee: total, status: 'Can be purchased in office & online', ...more });
const CERTIFIED = VET_ENROLMENTS.filter(row => held(row.item) && outcomeStatus(row).startsWith('Competency achieved')).slice(0, 2);
const certificate = (id: number, row: PreviewEnrolment, awardedOn: string, printedOn: string | null) => ({ id, studentContactId: row.person.id, studentName: row.person.name, studentSuburb: 'Riverbend', portalLink: printedOn ? `https://example.test/verify/${1000 + id}` : null, qualificationId: 1, nationalCode: 'CHC33021', title: 'Individual Support', level: 'Certificate III in', isQualification: false, awardedOn, issuedOn: printedOn, printedOn, revokedOn: null, expiryDate: null, number: 1000 + id, publicNotes: null, privateNotes: null, outcomes: [{ id: 4000 + row.id, issueDate: awardedOn, code: unitOf(row.item.course).code, name: unitOf(row.item.course).title, status: outcomeStatus(row) }] });
CERTIFIED.forEach((row, index) => {
  const outcome = outcomeList.rows.find(item => item.id === String(4000 + row.id));
  if (outcome) outcome.refs = { ...outcome.refs, 'certificateOutcomes.certificate.id': String(index + 1) };
});
(records.Certificate as FakeList).rows = CERTIFIED.map((row, index) => ({ id: String(index + 1), values: [row.person.name, 'Individual Support', index ? '2026-11-27' : '2026-11-20'], refs: { 'certificateOutcomes.outcome.id': String(4000 + row.id), 'student.contact.id': String(row.person.id) } }));
Object.assign(single, {
  faculty: Object.fromEntries(FACULTIES.map(item => [String(item.id), { id: item.id, name: item.name, code: item.code, webDescription: null, shortWebDescription: `Short courses and accredited training in ${item.name.toLowerCase()}.`, isShownOnWeb: true, relatedCourses: [] }])),
  discount: Object.fromEntries(DISCOUNTS.map(item => [String(item.id), { id: item.id, name: item.name, discountType: item.type, discountValue: item.value, discountPercent: item.percent, availableFor: 'Online and office', code: item.code, validFrom: null, validFromOffset: null, validTo: null, validToOffset: item.toOffset, hideOnWeb: item.code !== null, description: item.text, addByDefault: item.id === 1, minEnrolments: 1, discountConcessionTypes: item.id === 2 ? [{ id: 1, name: 'Health care card' }, { id: 2, name: 'Seniors card' }] : [], discountMemberships: [], discountCourseClasses: CLASSES.slice(0, item.id === 1 ? 4 : 1).map(entry => ({ id: entry.id, name: entry.course.name, code: uniqueCode(entry) })) }])),
  articleProduct: { '5': product(5, 'Barista workbook', 'WBBAR', 25, { description: 'Printed workbook handed out in the first session.' }), '6': product(6, 'First aid kit', 'KITFA', 39) },
  membershipProduct: { '7': product(7, 'Riverbend alumni', 'MEMALUM', 50, { expiryType: 'Days', expiryDays: 365, status: 'Can be purchased in office' }) },
  assessment: { '1': { id: 1, code: 'PRAC01', name: 'Practical demonstration', active: true, description: 'Demonstrate CPR on an adult manikin for two minutes.' }, '2': { id: 2, code: 'TEST01', name: 'Written test', active: true, description: null } },
  assessmentSubmission: Object.fromEntries(SUBMITTERS.map((row, index) => [String(index + 1), { id: index + 1, submittedOn: at('2026-11-28', 10, index), markedOn: index < 4 ? at('2026-12-01', 14) : null, tutorName: index < 4 ? row.item.tutor.name : null, enrolmentId: row.id, studentId: row.person.id, studentName: row.person.name, classId: row.item.id, courseClassName: `${row.item.course.name} ${uniqueCode(row.item)}`, assessmentId: 1, assessment: 'Practical demonstration', grade: null }])),
  lead: {
    '1': { id: 1, studentNotes: 'First aid for ten care staff, on their site if possible.', studentCount: 10, contactId: COMPANY.id, contactName: COMPANY.name, estimatedValue: 1500, nextActionOn: at('2026-12-09', 10), status: 'Open', assignToId: 3, assignTo: 'Alex Nguyen', relatedSellables: [{ id: 3, name: 'First Aid', code: 'FA', type: 'Course' }] },
    '2': { id: 2, studentNotes: null, studentCount: 1, contactId: PEOPLE[11]!.id, contactName: PEOPLE[11]!.name, estimatedValue: 280, nextActionOn: at('2026-12-08', 9), status: 'Open', assignTo: null, relatedSellables: [{ id: 5, name: 'Spanish Level 1', code: 'SPA', type: 'Course' }] }
  },
  priorLearning: { '1': { id: 1, title: 'First aid held from another provider', externalReference: 'RPL-17', qualificationId: 1, qualificationNationalCode: 'CHC33021', qualificationLevel: 'Certificate III in', qualificationName: 'Individual Support', notes: 'Statement of attainment sighted at the office.', contactId: PEOPLE[2]!.id, contactName: PEOPLE[2]!.name, outcomes: [{ id: 4999, moduleCode: 'HLTAID011', moduleName: 'Provide First Aid', status: 'Credit transfer (60)' }] } },
  certificate: Object.fromEntries(CERTIFIED.map((row, index) => [String(index + 1), certificate(index + 1, row, index ? '2026-11-27' : '2026-11-20', index ? null : '2026-11-24')])),
  payslip: Object.fromEntries(TUTORS.map((tutor, index) => [String(index + 1), { id: index + 1, status: index ? 'New' : 'Paid/Exported', payType: 'Employee', tutorId: tutor.id, tutorFullName: tutor.name, publicNotes: null, privateNotes: null, paylines: [{ id: 1, dateFor: '2026-11-24', description: 'Teaching', className: 'FA-14', quantity: 8, value: 62.5 }, { id: 2, dateFor: '2026-11-26', description: 'Marking', className: 'FA-14', quantity: 2, value: 45 }] }]))
});

// What Today asks. The preview stands in for the server's filtering with the ids each filter would select.
const unpaid = ENROLMENTS.filter(row => !row.paid);
const started = (row: PreviewEnrolment) => new Date(at(row.item.start, 18)) < new Date('2026-12-05T00:00:00.000Z');
const future = CLASSES.filter(item => !item.cancelled && !held(item));
const ids = (items: readonly { id: number }[]) => items.map(item => String(item.id));
classList.selects = {
  'startDateTime < tomorrow and endDateTime >= today and isCancelled is false': [],
  'startDateTime >= tomorrow and endDateTime >= tomorrow and isCancelled is false': ids(future),
  'startDateTime >= tomorrow and startDateTime <': ['203', '208'],
  'isCancelled is false and endDateTime before today': ids(CLASSES.filter(item => !item.cancelled && held(item))),
  'isCancelled is true': ids(CLASSES.filter(item => item.cancelled)),
  'course.isTraineeship == false': ids(CLASSES),
  'isMinEnrolments == false': ['208'],
  'tutorRoles is null': ['207']
};
applicationList.selects = Object.fromEntries(['New', 'In progress', 'Offered', 'Accepted', 'Rejected', 'Withdrawn'].map(status =>
  [`(status == ${status.toUpperCase().replace(' ', '_')})`, ids(APPLICATIONS.filter(item => item.status === status))]));
invoiceList.selects = {
  'amountOwing != null and amountOwing > 0 and type == 1': unpaid.map(row => String(row.invoice)),
  'amountOwing == 0 and type == 1': ENROLMENTS.filter(row => row.paid).map(row => String(row.invoice)),
  'overdue > 0 and amountOwing > 0': unpaid.filter(started).map(row => String(row.invoice))
};
// Today's cards: a handful taken today, and two that failed this week. Other filters on these lists select nothing here.
enrolmentList.selects = { ...enrolmentList.selects, 'createdOn >= today': enrolmentList.rows.slice(0, 6).map(row => row.id), 'status in (FAILED': enrolmentList.rows.slice(6, 8).map(row => row.id), 'status in (IN_TRANSACTION': enrolmentList.rows.slice(8, 9).map(row => row.id) };
paymentList.selects = { ...paymentList.selects, 'createdOn >= today': paymentList.rows.slice(0, 4).map(row => row.id) };
(records.AssessmentSubmission as FakeList).selects = { 'markedOn is null': SUBMITTERS.map((_, index) => String(index + 1)).slice(4), 'markedOn not is null': SUBMITTERS.map((_, index) => String(index + 1)).slice(0, 4) };


// Reference tables, read whole.
// Invented staff, for the users screen.
const users = [
  { id: 1, firstName: 'Alex', lastName: 'Nguyen', email: 'alex@riverbend.example', role: null, admin: true, active: true, lastLoggedIn: '2026-12-07T08:10:00.000Z' },
  { id: 2, firstName: 'Priya', lastName: 'Raman', email: 'priya@riverbend.example', role: 200, admin: false, active: true, lastLoggedIn: '2026-12-04T03:30:00.000Z' },
  { id: 3, firstName: 'Tom', lastName: 'Fischer', email: 'tom@riverbend.example', role: 201, admin: false, active: true, lastLoggedIn: null },
  { id: 4, firstName: 'Mele', lastName: 'Tupou', email: 'mele@riverbend.example', role: 201, admin: false, active: false, lastLoggedIn: '2026-06-18T01:00:00.000Z' }
];

// Scripts for the scheduled activity page: times are set against whenever the preview is opened.
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString();
const ran = (...hours: number[]) => hours.map(hour => ({ date: hoursAgo(Math.abs(hour)), status: hour < 0 ? 'Script failed' : 'Script executed' }));
const SCRIPTS = [
  { id: 1, name: 'Class reminder, two days before', shortDescription: 'Emails each student two days before their class starts.', trigger: { type: 'Schedule', cron: { scheduleType: 'Daily morning (about 6am)' } }, lastRun: ran(6, 30, 54, 78, 102) },
  { id: 2, name: 'Overdue invoice reminder', shortDescription: 'Emails anyone whose invoice is past its due date.', trigger: { type: 'Schedule', cron: { scheduleType: 'Daily morning (about 6am)' } }, lastRun: ran(-6, 30, 54, 78) },
  { id: 3, name: 'Nightly finance export', shortDescription: 'Sends the day\u2019s transactions to the accounting system.', trigger: { type: 'Schedule', cron: { scheduleType: 'Daily evening (about 8pm)' } }, lastRun: ran(88, 112, 136) },
  { id: 4, name: 'Waiting list check', shortDescription: 'Tells waiting students when a place opens.', trigger: { type: 'Schedule', cron: { scheduleType: 'Hourly' } }, lastRun: ran(1, 2, 3, 4, 5, 6, 7) },
  { id: 5, name: 'Month-end tutor pay summary', shortDescription: 'Prepares the tutor pay summary on the first of the month.', trigger: { type: 'Schedule', cron: { scheduleType: 'Custom', custom: '0 0 6 1 * ?' } }, lastRun: ran(150) },
  { id: 6, name: 'Enrolment confirmation', shortDescription: 'Emails a confirmation when an enrolment succeeds.', trigger: { type: 'Enrolment successful' }, lastRun: ran(2, 5, 9, 26, 31) },
  { id: 7, name: 'Class cancelled notice', shortDescription: 'Tells enrolled students when their class is cancelled.', trigger: { type: 'Class cancelled' }, lastRun: [] },
  { id: 8, name: 'Certificate issued email', shortDescription: 'Sends a certificate when one is created.', trigger: { type: 'On create', entityName: 'Certificate' }, lastRun: ran(50, 190) }
];

const gets: NonNullable<FakeServer['gets']> = {
  [`/list/plain?entity=Script&columns=name,automationStatus&search=${encodeURIComponent('automationStatus != Hidden')}&pageSize=1000&sortings=name&ascending=true`]: { rows: [...SCRIPTS.map(script => ({ id: String(script.id), values: [script.name, 'Enabled'] })), { id: '20', values: ['Birthday greeting', 'Installed but Disabled'] }] },
  ...Object.fromEntries(SCRIPTS.map(script => [`/list/entity/script/${script.id}`, script])),
  // What the server itself lists as most recently run: only scripts with a run on record.
  '/tag/list?entityName=Contact': CONTACT_TAGS,
  '/tag/list?entityName=Course': COURSE_TAGS,
  '/tag/list?entityName=CourseClass': COURSE_TAGS,
  '/preference?search=college.name': [{ uniqueKey: 'college.name', valueString: 'Riverbend Community College' }],
  // Two gift vouchers to try at the front desk: GIFT50 holds $50.00 and GIFT200 holds $200.00.
  ...Object.fromEntries([['GIFT50', '50.00', '901'], ['GIFT200', '200.00', '902']].map(([code, value, id]) => [
    `/list/plain?entity=Voucher&columns=product.name,code,expiryDate,redemptionValue,product.maxCoursesRedemption,redeemableBy.id,status&search=${encodeURIComponent(`code is "${code}"`)}&pageSize=2`,
    { rows: [{ id, values: ['Gift voucher', code, '2027-12-01', value, null, null, 'Active'] }] }
  ])),
  '/filter?entity=Contact': SAVED_CONTACT_FILTERS,
  '/list/entity/script/statistic': SCRIPTS.filter(script => script.lastRun.length > 0).map(script => ({ id: script.id, name: script.name, lastRuns: script.lastRun })),
  '/role': [{ id: 200, name: 'Financial Manager', rights: {} }, { id: 201, name: 'Enrolment Officer', rights: {} }, { id: 202, name: 'Course Manager', rights: {} }],
  [`/list/plain?entity=Site&columns=name&search=${encodeURIComponent('isAdministrationCentre == true')}&pageSize=50`]: { rows: [{ id: '1', values: ['Riverbend campus'] }] },
  '/holiday': [{ id: '1', description: 'Summer closure', startDate: '2026-12-21', endDate: '2027-01-08', repeat: 'year' }, { id: '2', description: 'Riverbend show day', startDate: '2027-03-12', endDate: '2027-03-12', repeat: 'none' }],
  '/preference/payment/type': [['Cash', 'Other', false, 1], ['Credit card', 'Credit card', true, 1], ['EFTPOS', 'EFTPOS', true, 1], ['Cheque', 'Cheque', false, 1]].map(([name, type, auto, account], index) => ({ id: index + 1, name, type, active: true, bankedAuto: auto, reconcilable: true, accountId: account })),
  '/preference/tax': [{ id: 1, code: 'GST', description: 'Australian GST', rate: 0.1, gst: true, payableAccountId: 4, receivableAccountId: 4 }, { id: 2, code: 'N', description: 'GST exempt', rate: 0, gst: false, payableAccountId: 4, receivableAccountId: 4 }],
  '/preference/concession/type': [{ id: 1, name: 'Health care card', requireNumber: true, requireExpary: true, allowOnWeb: true }, { id: 2, name: 'Seniors card', requireNumber: true, requireExpary: false, allowOnWeb: true }, { id: 3, name: 'Student', requireNumber: false, requireExpary: false, allowOnWeb: true }],
  '/preference/fundingcontract': [{ id: 1, name: 'Fee for service', flavour: 'NCVER (Standard AVETMISS)', active: true }, { id: 2, name: 'State funded', flavour: 'Skills Victoria', active: true }],
  '/preference/contact/relation/type': [{ id: 1, relationName: 'Employer', reverseRelationName: 'Staff', portalAccess: false, systemType: false }, { id: 2, relationName: 'Parent or guardian', reverseRelationName: 'Child', portalAccess: true, systemType: true }],
  '/preference/entity/relation/type': [{ id: 1, name: 'Level progression', fromName: 'previous', toName: 'next', shoppingCart: 'Suggestion', isShownOnWeb: true, description: 'Courses at other levels of the same subject.' }],
  '/preference/field/type': [{ id: 1, name: 'Dietary needs', entityType: 'Enrolment', dataType: 'Text', fieldKey: 'dietaryNeeds', mandatory: false }, { id: 2, name: 'How did you hear about us', entityType: 'Contact', dataType: 'List', fieldKey: 'heardAboutUs', mandatory: false }],
  '/datacollection/form': [{ id: 1, name: 'Short course enrolment', type: 'Enrolment', fields: [], headings: [{ name: 'About you', fields: [{}, {}, {}] }] }, { id: 2, name: 'Accredited course enrolment', type: 'Enrolment', fields: [], headings: [{ name: 'About you', fields: [{}, {}, {}, {}] }, { name: 'Your study', fields: [{}, {}, {}, {}, {}, {}] }] }, { id: 3, name: 'Class feedback', type: 'Survey', fields: [{}, {}], headings: [] }],
  '/datacollection/rule': [{ id: 1, name: 'Short course', enrolmentFormName: 'Short course enrolment', applicationFormName: null, waitingListFormName: null }, { id: 2, name: 'Accredited course', enrolmentFormName: 'Accredited course enrolment', applicationFormName: 'Accredited course enrolment', waitingListFormName: null }]
};

// The timetable: every class's sessions. The preview's classes sit on fixed dates, so the two weeks from today may be quiet.
const sessions = CLASSES.filter(item => !item.cancelled).flatMap(item => sessionsOf(item).map(session => ({ ...session, code: uniqueCode(item), classId: item.id })));
// So that Today always has something on: two sessions on whatever day the preview is opened, one in the
// morning and one in the evening, borrowed from the first two classes that are running.
{
  const day = new Date();
  const todayAt = (hour: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour).toISOString();
  // The morning session has a roll to mark: a line per student, as the server creates them, none marked yet.
  CLASSES.filter(item => !item.cancelled).slice(0, 1).forEach(item => {
    const held = classes[String(item.id)];
    if (!held) return;
    const names = ['Sam Lee', 'Kim Tran', 'Priya Nair', "Jack O'Brien", 'Mei Chen', 'Tom Baker'];
    held.sessions = [...(held.sessions ?? []), { id: 900000, name: null, start: todayAt(9), end: todayAt(12), room: item.room.name, site: roomSite(item.room), tutors: [item.tutor.name] }];
    held.attendance = [...(held.attendance ?? []), ...names.map((contactName, index) => ({ id: 990000 + index, sessionId: 900000, contactId: 5000 + index, contactName, attendanceType: 'Unmarked', note: null }))];
  });
  CLASSES.filter(item => !item.cancelled).slice(0, 2).forEach((item, index) => sessions.push({
    id: 900000 + index, name: item.course.name, start: todayAt(index === 0 ? 9 : 18), end: todayAt(index === 0 ? 12 : 21),
    room: index === 0 ? item.room.name : null as unknown as string, site: index === 0 ? roomSite(item.room) : null as unknown as string, tutors: [item.tutor.name], code: uniqueCode(item), classId: item.id
  }));
}
Object.assign(gets, {
  '/tag/list': [{ id: 1, name: 'Delivery mode', status: 'Private', childrenCount: 3, taggedRecordsCount: 7, requirements: [{ type: 'Course' }, { type: 'CourseClass' }] }, { id: 2, name: 'Interests', status: 'Show on website', childrenCount: 6, taggedRecordsCount: 31, requirements: [{ type: 'Contact' }] }],
  '/tag/checklist': [{ id: 3, name: 'Before a class runs', status: 'Private', childrenCount: 5, taggedRecordsCount: 4, requirements: [{ type: 'CourseClass' }] }],
  '/list/plain?entity=Tag&columns=id&search=nodeType%20%3D%20TAG%20and%20parentTag%20%3D%20null%20and%20specialType%20%3D%20SUBJECTS': { rows: [{ id: '10', values: ['10'] }] },
  '/tag/10': { id: 10, name: 'Subjects', childTags: [{ id: 11, name: 'Health and care', status: 'Show on website', childrenCount: 0, taggedRecordsCount: 2 }, { id: 12, name: 'Hospitality', status: 'Show on website', childrenCount: 0, taggedRecordsCount: 1 }, { id: 13, name: 'Arts and languages', status: 'Show on website', childrenCount: 2, taggedRecordsCount: 2 }] },
  '/list/plain?entity=DefinedTutorRole&columns=name,description,active': { rows: [{ id: '1', values: ['Tutor', 'Leads the class', 'true'] }, { id: '2', values: ['Assistant', 'Supports the tutor', 'true'] }] },
  '/list/entity/definedTutorRole/1': { id: 1, payRates: [{}] },
  '/list/entity/definedTutorRole/2': { id: 2, payRates: [] }
});

// Student feedback and documents.
const FEEDBACK = ENROLMENTS.filter(row => held(row.item)).slice(0, 4);
const COMMENTS = ['Clear and well paced. I would do the next level.', 'Good tutor, but the room was cold.', null, 'Too much to cover in one day.'];
(records.Survey as FakeList) = { columns: [text('Student', 'enrolment.student.contact.fullName'), text('Class', 'enrolment.courseClass.uniqueCode'), text('Recommend', 'netPromoterScore', { sortable: false })], rows: FEEDBACK.map((row, index) => ({ id: String(index + 1), values: [row.person.name, uniqueCode(row.item), String([10, 7, 9, 4][index])] })) };
(records.Document as FakeList) = { columns: [text('Name', 'name'), text('Added', 'added', { type: 'Datetime' }), text('Size', 'currentVersion.byteSize', { sortable: false })], rows: [{ id: '1', values: ['Barista workbook', at('2026-11-01', 9), '150 kb'] }, { id: '2', values: ['First aid assessment guide', at('2026-11-10', 9), '320 kb'] }] };
Object.assign(single, {
  survey: Object.fromEntries(FEEDBACK.map((row, index) => [String(index + 1), { id: index + 1, studentContactId: row.person.id, studentName: row.person.name, netPromoterScore: [10, 7, 9, 4][index], venueScore: [5, 2, 4, 3][index], courseScore: [5, 4, 5, 2][index], tutorScore: [5, 5, 5, 3][index], visibility: index === 0 ? 'Public testimonial' : 'Waiting review', testimonial: index === 0 ? 'Clear and well paced.' : null, comment: COMMENTS[index], siteId: 1, siteName: roomSite(row.item.room), roomId: row.item.room.id, roomName: row.item.room.name, classId: row.item.id, className: `${row.item.course.name} ${uniqueCode(row.item)}`, tutors: { [row.item.tutor.id]: row.item.tutor.name } }])),
  document: {
    '1': { id: 1, name: 'Barista workbook', description: 'Handed out in the first session.', added: at('2026-11-01', 9), access: 'Tutors and enrolled students', shared: true, removed: false, attachedRecordsCount: 2, versions: [{ id: 2, added: at('2026-11-20', 9), current: true, createdBy: 'Alex Nguyen', fileName: 'barista-workbook-v2.pdf', mimeType: 'application/pdf', size: '150 kb', url: null }, { id: 1, added: at('2026-11-01', 9), current: false, createdBy: 'Alex Nguyen', fileName: 'barista-workbook.pdf', mimeType: 'application/pdf', size: '140 kb', url: null }], attachmentRelations: [{ entity: 'CourseClass', label: 'Barista Basics BAR-3', entityId: 200 }, { entity: 'CourseClass', label: 'Barista Basics BAR-2', entityId: 201 }] },
    '2': { id: 2, name: 'First aid assessment guide', description: null, added: at('2026-11-10', 9), access: 'Tutors only', shared: false, removed: false, attachedRecordsCount: 1, versions: [{ id: 3, added: at('2026-11-10', 9), current: true, createdBy: 'Alex Nguyen', fileName: 'first-aid-assessment.pdf', mimeType: 'application/pdf', size: '320 kb', url: null }], attachmentRelations: [{ entity: 'Course', label: 'First Aid', entityId: 3 }] }
  }
});

// Automation catalogues.
const cataloguePath = (entity: string) => `/list/plain?entity=${entity}&columns=name,category,automationStatus,shortDescription,keyCode&search=automationStatus%20!%3D%20Hidden&pageSize=1000&sortings=name&ascending=true`;
const items = (rows: (string | null)[][]) => ({ rows: rows.map((values, index) => ({ id: String(index + 1), values })) });
Object.assign(gets, {
  [cataloguePath('Script')]: items([['Class reminder', 'Marketing', 'Enabled', 'Emails students two days before a class starts', 'ish.script.classReminder'], ['Abandoned cart reminder', 'Marketing', 'Not Installed', 'Follows up an enrolment that was started and not finished', 'ish.script.abandonedCart'], ['Riverbend welcome call list', null, 'Enabled', 'Lists new students for a welcome call each Monday', 'riverbend.welcomeCalls']]),
  [cataloguePath('EmailTemplate')]: items([['Enrolment confirmation', null, 'Enabled', null, 'ish.email.enrolmentConfirmation'], ['Class cancelled', null, 'Enabled', null, 'ish.email.classCancelled'], ['Tax invoice', null, 'Installed but disabled', null, 'ish.email.taxInvoice']]),
  [cataloguePath('ExportTemplate')]: items([['Class list CSV', 'education', 'Enabled', 'The students in a class, one row each', 'ish.onCourse.classList.csv'], ['Account CSV', 'accounting', 'Enabled', 'A list of accounts', 'ish.onCourse.account.csv']]),
  [cataloguePath('Import')]: items([['Contacts from CSV', 'contacts', 'Enabled', 'Add or update contacts from a spreadsheet', 'ish.onCourse.import.contact.csv']]),
  [cataloguePath('Report')]: items([['Class roll', null, 'Enabled', null, 'ish.onCourse.classRoll'], ['Academic transcript', null, 'Enabled', null, 'ish.onCourse.academicTranscript'], ['Certificate', null, 'Enabled', null, 'ish.onCourse.certificate']]),
  '/list/plain?entity=ReportOverlay&columns=name&pageSize=1000&sortings=name&ascending=true': items([['Riverbend letterhead'], ['Riverbend certificate']]),
  '/integration': [{ id: 1, name: 'Riverbend accounts', type: 'xero' }, { id: 2, name: 'Riverbend newsletter', type: 'mailchimp' }]
});

// Pricing an enrolment. The preview answers any search with a few people and classes, since it cannot filter.
const quotePeople = { rows: PEOPLE.slice(0, 5).map(person => ({ id: String(person.id), values: [person.name.split(' ')[0] ?? '', person.name.split(' ').slice(1).join(' '), null] })) };
const quoteClasses = { rows: future.slice(0, 5).map(item => ({ id: String(item.id), values: [item.course.name, uniqueCode(item), at(item.start, 18), String(item.course.fee), String(Math.max(0, item.max - item.students)), String(item.course.id), 'true'] })) };
const fees = Object.fromEntries(CLASSES.map(item => [String(item.id), item.course.fee]));
const refusals = Object.fromEntries(CLASSES.filter(item => item.students >= item.max).map(item => [String(item.id), `No places available for class ${uniqueCode(item)}`]));

// The rollover preview asks for classes that started between two days, whichever days are typed.
const plainSearch: NonNullable<FakeServer['plainSearch']> = (entity, search) => {
  const period = /^startDateTime >= (\d{4}-\d{2}-\d{2}) and startDateTime < (\d{4}-\d{2}-\d{2})/.exec(search);
  if (entity !== 'CourseClass' || !period) return undefined;
  return CLASSES.filter(item => item.start >= (period[1] ?? '') && item.start < (period[2] ?? ''))
    .map(item => ({ id: String(item.id), values: [item.course.name, uniqueCode(item), at(item.start, 18), String(item.students), String(item.max), String(Boolean(item.cancelled))] }));
};

// Records behind links the preview offers but had no page for: the other sends on Messages sent, and the unit
// recognised by prior learning. Without them those links ended at "There is no message with this number".
Object.assign(single.message ?? {}, Object.fromEntries([
  ...PEOPLE.slice(0, 3).map((person, index) => [String(index + 20), { id: index + 20, contactId: person.id, sentToContactFullname: person.name, subject: 'Your enrolment is confirmed', message: `Hi ${person.first},\n\nYour enrolment is confirmed. We will write again a week before the class starts.\n\nRiverbend Community College`, sms: null, postDescription: null, createdOn: at('2026-11-12', 14 + index * 2, 0) }]),
  ...PEOPLE.slice(0, 2).map((person, index) => [String(index + 30), { id: index + 30, contactId: person.id, sentToContactFullname: person.name, subject: 'Invoice reminder', message: null, sms: `Riverbend Community College: a reminder that your invoice is due this week.`, postDescription: null, createdOn: at('2026-11-26', 10, 0) }])
]));
Object.assign(single.outcome ?? {}, { '4999': { id: 4999, contactId: PEOPLE[2]!.id, enrolmentId: null, studentName: PEOPLE[2]!.name, moduleId: null, moduleCode: 'HLTAID011', moduleName: 'Provide First Aid', startDateOverridden: false, endDateOverridden: false, actualStartDate: null, actualEndDate: null, hoursAttended: 0, printed: false, startDate: '2026-03-02', endDate: '2026-03-02', reportableHours: 18, deliveryMode: 'Not applicable (RPL or credit transfer)', fundingSource: 'Domestic full fee paying student', status: 'Credit transfer (60)', isPriorLearning: true, hasCertificate: false } });

export const PREVIEW_SERVER: FakeServer = { session: 'in', signIn: { password: '*' }, plainSearch,
  user: { firstName: 'Alex', lastName: 'Nguyen' }, records, classes, single, gets, users, sessions, fees, refusals, offers: Object.fromEntries(CLASSES.slice(0, 4).map(item => [String(item.id), [{ id: 1, name: 'Early bird', percent: 0.1 }, { id: 2, name: 'Concession', percent: 0.1667 }]])), getsStartingWith: { '/list/plain?entity=Contact&columns=firstName,lastName,email&': quotePeople, '/list/plain?entity=CourseClass&columns=course.name,uniqueCode,startDateTime,feeIncGst,placesLeft': quoteClasses } };
