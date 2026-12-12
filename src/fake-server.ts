export interface FakeServer {
  /**
   * How the stand-in behaves, matching release 124.2.2 as observed on the Gippsland demo:
   * 'in'   signed in. The current-user path gives first and last name only; the permission path answers.
   * 'out'  nobody signed in. The current-user path still answers 200, with empty names; the permission path answers 401.
   * 'down' the connection fails. 'page' a web page answers in place of the API.
   */
  session?: 'in' | 'out' | 'down' | 'page';
  user?: { firstName: string; lastName: string };
  /** Record types the user may not list. */
  denied?: readonly string[];
  /** Things the user may not do, as the permission check is asked: 'POST /preference', 'GET /user'. */
  deniedAsks?: readonly string[];
  /** Records held, by record type. Each is served through the list path in the real server's shape. */
  records?: Record<string, FakeList>;
  /** Number of calls, from the first, that fail to connect before the server starts answering. */
  failFirst?: number;
  /** Single class records, by id, with the parts the class service serves separately. */
  classes?: Record<string, { record: object; sessions?: object[]; tutors?: object[]; costs?: object[]; attendance?: object[]; assessments?: object[]; plan?: object[] }>;
  /** Other single records, by service name and id: { course: { '9': {...} } }. */
  single?: Record<string, Record<string, object>>;
  /** Sessions for the timetable, in full. The search answers with those that start inside the window asked for. */
  sessions?: { id: number; start: string; end: string }[];
  /** For pricing a cart: the fee of a class including GST, and the sentence that refuses a class, each by class id. */
  fees?: Record<string, number>;
  /** Discounts on offer by class id, each a fraction off. A cart naming any other discount gets the server's 500. */
  offers?: Record<string, { id: number; name: string; percent: number }[]>;
  refusals?: Record<string, string>;
  /** For a stand-in that cannot search: any read whose path starts with a key is answered with its value. */
  getsStartingWith?: Record<string, unknown>;
  /** Other things read whole, by path under /a/v1: { '/preference/tax': [...] }. */
  gets?: Record<string, unknown>;
  /** Record types this person may read but not change: a save is answered 403. */
  readOnly?: string[];
  /** A reason the checkout's save refuses with, though pricing accepted the cart. */
  saveRefused?: string;
  /** True when the checkout's save does not answer, so the outcome is unknown. */
  saveFails?: boolean;
  /** Record types the service does not count: their list answers carry no total, as the audit trail's does. */
  uncounted?: string[];
  /** The people who can sign in, as the user service lists them. A user that is added joins them. */
  users?: object[];
  /** How adding a user goes wrong: 'forbidden' for a role without the right, 'lost' when no answer comes, or the server's sentence. */
  userTrouble?: string;
  /**
   * For signing in on the new client's own page: the password that is right, and what the server asks for
   * before it lets the person in, in the server's own order. `code` is the six digits it accepts.
   */
  signIn?: { password: string; asks?: readonly ('licence' | 'change' | 'elsewhere' | 'offer' | 'setup' | 'code')[]; code?: number; refuses?: string };
  /** Notes by record, as 'Contact:86'. A note that is added joins them, unless `notesLost` is set. */
  notes?: Record<string, object[]>;
  /** How adding a note goes wrong: 'lost' answers done and saves nothing, as the real service can; 'forbidden' refuses. */
  notesTrouble?: 'lost' | 'forbidden';
  /** Answers a plain search by working it out, where the exact search cannot be listed ahead. Undefined passes it on. */
  plainSearch?: (entity: string, search: string) => { id: string; values: (string | null)[] }[] | undefined;
  /** How adding a contact goes wrong: 'lost' when no answer comes, or the server's sentence for a refusal. */
  contactTrouble?: string;
  /**
   * How saving a whole record goes wrong, by service name ('contact', 'courseClass'): 'lost' when no answer comes,
   * 'saved-then-lost' when it saves and the answer is lost, or the server's sentence for a refusal.
   */
  putTrouble?: Record<string, string>;
  /** How adding a waiting list entry goes wrong: 'lost', 'saved-then-lost', or the server's sentence for a refusal. */
  waitingTrouble?: string;
  /** True when saving a roll does not answer, so the outcome is unknown. */
  rollFails?: boolean;
  /** True when saving a layout is refused. */
  refuseLayout?: boolean;
  /** After the first permission answer, the rest never arrive: a server that is slow to answer. */
  stallAccess?: boolean;
}

export interface FakeList {
  columns: { title: string; attribute: string; type?: string | null; visible?: boolean; system?: boolean | null; sortable?: boolean; sortFields?: string[]; width?: number }[];
  /** `refs` says what a row belongs to, by search field: { 'courseClass.id': '200' }. A search on one of them narrows to it. */
  rows: { id: string; values: (string | null)[]; refs?: Record<string, string>; more?: Record<string, string | null> }[];
  /** Stands in for the server's filtering: a piece of a filter expression, and the ids of the rows it selects. */
  selects?: Record<string, readonly string[]>;
  /** Stands in for the server's tag filtering: a tag id, and the ids of the rows that carry it. */
  tagged?: Record<string, readonly string[]>;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/**
 * Stands in for the onCourse server: in tests, and in the clickable preview. Returns the function to answer
 * requests with, and the list of calls made.
 */
export const fakeAnswers = ({ session: startsAs = 'in', signIn, user, denied = [], deniedAsks = [], records = {}, failFirst = 0, stallAccess = false, classes = {}, single = {}, refuseLayout = false, readOnly = [], gets = {}, sessions = [], fees = {}, refusals = {}, getsStartingWith = {}, offers = {}, uncounted = [], saveFails = false, rollFails = false, notes = {}, notesTrouble, contactTrouble, plainSearch, saveRefused, users, userTrouble, putTrouble = {}, waitingTrouble }: FakeServer = {}) => {
  const staff = [...(users ?? [])];
  let session = startsAs;
  let accessAsked = 0;
  // Each person's saved layout per record type; the list comes back in its order, as on the real server.
  const layouts: Record<string, { sortings?: { attribute: string; ascending: boolean }[] }> = {};
  const calls: { url: string; method: string; body?: unknown }[] = [];
  const answer = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) as { path?: string } : undefined;
    calls.push({ url, method, body });
    if (calls.length <= failFirst) throw new TypeError('Failed to fetch');
    if (session === 'down') throw new TypeError('Failed to fetch');
    if (session === 'page') return new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } });
    if (url === '/a/v1/login' && method === 'GET') {
      const name = session === 'in' ? user ?? { firstName: 'Alex', lastName: 'Nguyen' } : { firstName: null, lastName: null };
      return json({ id: null, login: null, email: null, ...name });
    }
    // Signing in, as the existing service does it: every refusal is a 401 that names what is needed next.
    if (url === '/a/v1/login' && method === 'PUT' && signIn) {
      const sent = (body ?? {}) as { login?: string; password?: string; eulaAccess?: boolean; kickOut?: boolean; skipTfa?: boolean; token?: number };
      const no = (loginStatus: string, errorMessage: string | null = null, more: object = {}) => json({ loginStatus, errorMessage, ...more }, 401);
      const asks = signIn.asks ?? [];
      if (!sent.login || !sent.password) return json({ loginStatus: 'Invalid credentials', errorMessage: 'Email / password data must be specified' }, 400);
      if (signIn.refuses) return no('Invalid credentials', signIn.refuses);
      // The clickable preview lets anything in ('*'): there is no real account behind it.
      if (signIn.password !== '*' && sent.password !== signIn.password) return no('Invalid credentials', 'Invalid email / password');
      if (asks.includes('licence') && !sent.eulaAccess) return no('Eula required', 'Eula required', { eulaUrl: 'https://www.ish.com.au/licence' });
      if (asks.includes('change')) return no('Forced password update');
      if (asks.includes('elsewhere') && !sent.kickOut) return no('Concurrent sessions found', 'You are currently logged in from another session.');
      if (asks.includes('offer') && !sent.skipTfa) return no('TFA optional', '', { totpUrl: 'otpauth://totp/x' });
      if (asks.includes('setup')) return no('TFA required', 'Two factor authentication required for this user.');
      if (asks.includes('code') && sent.token === undefined) return no('Token required', 'Auth Token required');
      if (asks.includes('code') && sent.token !== (signIn.code ?? 123456)) return no('Invalid or expired token', 'Invalid token');
      session = 'in';
      return json({ loginStatus: 'Login successful', errorMessage: null, lastLoginOn: '2026-12-01T00:00:00.000Z' });
    }
    if (url === '/a/v1/logout' && method === 'PUT') { session = 'out'; return new Response(null, { status: 204 }); }
    if (session === 'out') return json({ message: 'Unauthorized', status: '401' }, 401);
    if (url === '/a/v1/access' && method === 'POST') {
      accessAsked++;
      if (stallAccess && accessAsked > 1) return new Promise<Response>(() => { /* never answers */ });
      if (deniedAsks.includes(`${(body as { method?: string }).method ?? ''} ${(body?.path ?? '').replace('/a/v1', '')}`)) return json({ hasAccess: false, cause: '' });
      if ((body?.path ?? '').includes('/checkout/')) return json({ hasAccess: !readOnly.includes('Enrolment') && !denied.includes('Enrolment'), cause: '' });
      if ((body?.path ?? '').includes('/courseClass/duplicate')) return json({ hasAccess: !readOnly.includes('CourseClass') && !denied.includes('CourseClass'), cause: '' });
      if (/\/list\/entity\/waitingList$/.test(body?.path ?? '') && (body as { method?: string }).method === 'POST') return json({ hasAccess: !readOnly.includes('WaitingList'), cause: '' });
      const saved = /\/list\/entity\/(\w+)\/\d+$/.exec(body?.path ?? '')?.[1];
      if (saved && (body as { method?: string }).method === 'PUT') {
        const type = saved === 'courseClass' ? 'CourseClass' : saved.charAt(0).toUpperCase() + saved.slice(1);
        return json({ hasAccess: !readOnly.includes(type) && !denied.includes(type), cause: '' });
      }
      const entity = /entity=(\w+)/.exec(body?.path ?? '')?.[1] ?? '';
      return json({ hasAccess: !denied.includes(entity), cause: '' });
    }
    if (url.startsWith('/a/v1/list/column?') && method === 'PUT') {
      if (refuseLayout) return json({ errorMessage: 'Sorry, you have no permissions to edit this entity.' }, 403);
      layouts[new URL(url, 'http://localhost').searchParams.get('tableModelIdentifier') ?? ''] = body as { sortings?: { attribute: string; ascending: boolean }[] };
      return new Response(null, { status: 204 });
    }
    if (url.startsWith('/a/v1/list?') && method === 'POST') {
      // Asked the way the real client must ask: the record type in the address, everything else in the body.
      const entity = new URL(url, 'http://localhost').searchParams.get('entity') ?? '';
      const asked = (body ?? {}) as { search?: string; filter?: string; pageSize?: number; offset?: number; tagGroups?: { tagIds: number[] }[] };
      const query = { get: (name: 'search' | 'pageSize' | 'offset') => asked[name] === undefined ? null : String(asked[name]) };
      const list = records[entity];
      if (denied.includes(entity)) return json({ message: 'Forbidden' }, 403);
      if (!list) return json({ message: 'Unknown entity' }, 400);
      const search = query.get('search');
      // The real server accepts only its own search language; a bare word is refused.
      if (search && !/ ~ "| == \d/.test(search)) return json({ message: 'Invalid search expression' }, 400);
      const wanted = search ? (/ ~ "((?:[^"\\]|\\.)*)"/.exec(search)?.[1] ?? '').replace(/\\(.)/g, '$1').toLowerCase() : '';
      const picked = Object.entries(list.selects ?? {}).filter(([piece]) => asked.filter?.includes(piece)).flatMap(([, ids]) => ids);
      const filtered = asked.filter && list.selects ? list.rows.filter(row => picked.includes(row.id)) : list.rows;
      // Tags as the server applies them: every group must match, and any tag within a group.
      const pool = (asked.tagGroups ?? []).reduce((rows, group) => rows.filter(row => group.tagIds.some(id => list.tagged?.[String(id)]?.includes(row.id))), filtered);
      // "x.id == 5" narrows to what belongs to record 5; "... and id != 9" also leaves record 9 itself out.
      const belongs = /^([\w.]+) == (\d+)(?: and id != (\d+))?$/.exec(search ?? '');
      const owned = belongs && pool.some(row => row.refs) ? pool.filter(row => row.refs?.[belongs[1] ?? ''] === belongs[2] && row.id !== belongs[3]) : pool;
      const matching = wanted ? owned.filter(row => row.values.some(value => value?.toLowerCase().includes(wanted))) : owned;
      const pageSize = Number(query.get('pageSize') ?? 50);
      const offset = Number(query.get('offset') ?? 0);
      const sort = layouts[entity]?.sortings ?? [];
      const by = sort[0];
      const place = by ? list.columns.filter(column => column.visible || column.system).findIndex(column => column.attribute === by.attribute) : -1;
      const ordered = by && place >= 0
        ? [...matching].sort((a, b) => (a.values[place] ?? '').localeCompare(b.values[place] ?? '', undefined, { numeric: true }) * (by.ascending ? 1 : -1))
        : matching;
      return json({
        entity, search, pageSize, offset, sort, columns: list.columns,
        rows: ordered.slice(offset, offset + pageSize), filteredCount: uncounted.includes(entity) ? null : matching.length,
        layout: 'Three column', filterColumnWidth: 200, tagsOrder: []
      });
    }
    // Notes on a record. Reading needs the record's own right; adding is refused for a role without it.
    const notePath = /^\/a\/v1\/list\/entity\/note\?entityName=(\w+)&entityId=(\d+)$/.exec(url);
    if (notePath) {
      const key = `${notePath[1]}:${notePath[2]}`;
      if (denied.includes(notePath[1] ?? '')) return json({ message: 'Forbidden' }, 403);
      if (method === 'GET') return json(notes[key] ?? []);
      if (method === 'POST') {
        const sent = (body ?? {}) as { message?: string };
        if (notesTrouble === 'forbidden') return json({ errorMessage: 'Sorry, you have no permissions to edit this entity.' }, 403);
        if (!sent.message || !sent.message.trim()) return json({ id: null, propertyName: 'message', errorMessage: 'Message is required.' }, 400);
        if (notesTrouble !== 'lost') notes[key] = [...(notes[key] ?? []), { id: 7000 + (notes[key]?.length ?? 0), message: sent.message, created: new Date().toISOString(), createdBy: 'Alex Nguyen' }];
        return new Response(null, { status: 204 });
      }
    }
    // Saving marks on a roll, as the attendance service does: each line by its id, whole; a reason is required
    // for an absence with a reason; the lines sent are the only ones changed.
    const rollPath = /^\/a\/v1\/list\/entity\/courseClass\/attendance\/student\/(\d+)$/.exec(url);
    if (rollPath && method === 'POST') {
      const held = (classes[rollPath[1] ?? '']?.attendance ?? []) as { id: number; attendanceType: string; note: string | null }[];
      const sent = (Array.isArray(body) ? body : []) as { id?: number; attendanceType?: string; note?: string | null }[];
      if (readOnly.includes('CourseClass')) return json({ errorMessage: 'Sorry, you have no permissions to edit student attendance. Please contact your administrator' }, 403);
      if (rollFails) return json({ message: 'unavailable' }, 503);
      for (const line of sent) {
        if (!held.some(item => item.id === line.id)) return json({ id: line.id, propertyName: 'id', errorMessage: 'Record with id does not exist.' }, 400);
        if (!line.attendanceType) return json({ id: line.id, propertyName: 'attendanceType', errorMessage: 'Attendance type is required' }, 400);
        if (line.attendanceType === 'Absent with reason' && (line.note === null || line.note === undefined)) return json({ id: line.id, propertyName: 'note', errorMessage: "You must enter an explanation for a student marked as 'Absent with reason.'" }, 400);
      }
      for (const line of sent) Object.assign(held.find(item => item.id === line.id) ?? {}, line);
      return new Response(null, { status: 204 });
    }
    const classPath = /^\/a\/v1\/list\/entity\/courseClass\/(?:(timetable|tutor|budget|attendance\/student|assessment|trainingPlan)\/)?(\d+)$/.exec(url);
    if (classPath && method === 'GET') {
      const found = classes[classPath[2] ?? ''];
      if (denied.includes('CourseClass')) return json({ message: 'Forbidden' }, 403);
      // The real server answers 400 for a class that does not exist.
      if (!found) return json({ message: 'Record with id not found' }, 400);
      if (classPath[1] === 'timetable') return json(found.sessions ?? []);
      if (classPath[1] === 'tutor') return json(found.tutors ?? []);
      if (classPath[1] === 'budget') return json(found.costs ?? []);
      if (classPath[1] === 'attendance/student') return json(found.attendance ?? []);
      if (classPath[1] === 'assessment') return json(found.assessments ?? []);
      if (classPath[1] === 'trainingPlan') return json(found.plan ?? []);
      return json(found.record);
    }
    // Adding a contact: a name is required, and the answer is the new record's number in a list.
    if (url === '/a/v1/list/entity/contact' && method === 'POST') {
      const sent = (body ?? {}) as { firstName?: string; lastName?: string };
      if (readOnly.includes('Contact')) return json({ errorMessage: 'Sorry, you have no permissions to create contact. Please contact your administrator' }, 403);
      if (contactTrouble === 'lost') return json({ message: 'unavailable' }, 503);
      if (contactTrouble) return json({ id: null, propertyName: 'email', errorMessage: contactTrouble }, 400);
      if (!sent.lastName) return json({ id: null, propertyName: 'lastName', errorMessage: 'You need to enter a contact last name.' }, 400);
      (single.contact ??= {})['950'] = { financialData: [], ...sent, id: 950 };
      return json([950]);
    }
    const onePath = /^\/a\/v1\/list\/entity\/(course|contact|enrolment|invoice|application|waitingList|paymentIn|site|room|qualification|module|message|outcome|paymentOut|banking|account|accountTransaction|corporatepass|voucherProduct|sales|faculty|discount|articleProduct|membershipProduct|assessment|assessmentSubmission|lead|priorLearning|certificate|payslip|survey|document|audit)\/(\d+)$/.exec(url);
    if (onePath && method === 'GET') {
      const found = single[onePath[1] ?? '']?.[onePath[2] ?? ''];
      return found ? json(found) : json({ errorMessage: 'Record with id does not exist.' }, 400);
    }
    if (url === '/a/v1/timetable/session' && method === 'POST') {
      const asked = (body ?? {}) as { from?: string; to?: string };
      return json(sessions.filter(session => (!asked.from || session.start >= asked.from) && (!asked.to || session.start < asked.to)).map(session => ({ id: session.id, start: session.start, end: session.end, name: null, classId: null })));
    }
    if (url.startsWith('/a/v1/timetable/session?ids=') && method === 'GET') {
      const wanted = url.slice(url.indexOf('=') + 1).split(',');
      return json(sessions.filter(session => wanted.includes(String(session.id))));
    }
    // The user service. Only a role with the right may read or add; an email can be used once.
    if (url === '/a/v1/user' && users) {
      if (userTrouble === 'forbidden') return json({ errorMessage: 'Sorry, you have no permissions to view this entity.' }, 403);
      if (method === 'GET') return json(staff);
      if (method === 'POST') {
        const sent = (body ?? {}) as { email?: string; password?: string };
        if (userTrouble === 'lost') return json({ message: 'unavailable' }, 503);
        if (userTrouble) return json({ id: null, propertyName: 'email', errorMessage: userTrouble }, 400);
        if (sent.password) return json({ id: null, propertyName: 'password', errorMessage: 'Password cannot be created for new users.' }, 400);
        if (staff.some(user => (user as { email?: string }).email === sent.email)) return json({ id: null, propertyName: 'email', errorMessage: 'Email should be unique.' }, 400);
        staff.push({ id: 900 + staff.length, lastLoggedIn: null, ...sent });
        return new Response(null, { status: 204 });
      }
    }
    // A search the stand-in works out for itself, for the clickable preview where what is typed is not known ahead.
    if (method === 'GET' && plainSearch && url.startsWith('/a/v1/list/plain?') && !(url.slice(5) in gets)) {
      const asked = new URL(url, 'http://localhost').searchParams;
      const rows = plainSearch(asked.get('entity') ?? '', asked.get('search') ?? '');
      if (rows) return json({ rows });
    }
    // Any list asked for by its columns, from the same invented records: each column by its attribute, from the
    // row's values or its `more`, narrowed by the filter pieces and by "~" text the way the list service is.
    if (method === 'GET' && url.startsWith('/a/v1/list/plain?') && !(url.slice(5) in gets) && !Object.keys(getsStartingWith).some(start => url.startsWith(`/a/v1${start}`))) {
      const asked = new URL(url, 'http://localhost').searchParams;
      const entity = asked.get('entity') ?? '';
      const list = records[entity];
      if (denied.includes(entity)) return json({ message: 'Forbidden' }, 403);
      if (list) {
        const search = asked.get('search') ?? '';
        const pieces = Object.entries(list.selects ?? {}).filter(([piece]) => search.includes(piece));
        const picked = new Set(pieces.flatMap(([, ids]) => ids));
        const narrowed = pieces.length > 0 ? list.rows.filter(row => picked.has(row.id)) : list.rows;
        const wanted = (/ ~ "((?:[^"\\]|\\.)*)"/.exec(search)?.[1] ?? '').toLowerCase();
        const matching = wanted ? narrowed.filter(row => row.values.some(value => value?.toLowerCase().includes(wanted))) : narrowed;
        const columns = (asked.get('columns') ?? '').split(',').filter(Boolean);
        const offset = Number(asked.get('offset') ?? 0), pageSize = Number(asked.get('pageSize') ?? 50);
        const value = (row: FakeList['rows'][number], attribute: string) => {
          const at = list.columns.findIndex(column => column.attribute === attribute);
          return at >= 0 ? row.values[at] ?? null : row.more?.[attribute] ?? null;
        };
        return json({ rows: matching.slice(offset, offset + pageSize).map(row => ({ id: row.id, values: columns.map(column => column === 'id' ? row.id : value(row, column)) })) });
      }
    }
    if (method === 'GET' && url.startsWith('/a/v1') && url.slice(5) in gets) return json(gets[url.slice(5)]);
    if (method === 'GET') { const key = Object.keys(getsStartingWith).find(start => url.startsWith(`/a/v1${start}`)); if (key && !(url.slice(5) in gets)) return json(getsStartingWith[key]); }
    if (url.startsWith('/a/v1/checkout/discount?') && method === 'GET') {
      const classId = /[?&]classId=(\d+)/.exec(url)?.[1] ?? '';
      return json((offers[classId] ?? []).map(offer => ({ discount: { id: offer.id, name: offer.name }, forecast: null, discountOverride: null })));
    }
    // Pricing a cart: the checkout's dry run. `refusals` are sentences keyed by class id; a refused class refuses the cart.
    // Saving a cart, as the checkout's service for payments that are not a card does. It checks the cart the
    // same way pricing does, and refuses a card type. A test reads what was sent from the calls.
    if (url === '/a/v1/checkout/submitPayment' && method === 'POST') {
      const sent = (body ?? {}) as { paymentMethodId?: number | null; payNow?: number; contactNodes?: { contactId: number; enrolments: { classId: number }[] }[] };
      if (readOnly.includes('Enrolment')) return json({ errorMessage: 'Sorry, you have no permissions to make checkout. Please contact your administrator' }, 403);
      if (saveFails) return json({ message: 'unavailable' }, 503);
      if (saveRefused) return json([{ nodeId: null, itemId: null, propertyName: null, error: saveRefused }], 400);
      const refused = [...new Set((sent.contactNodes ?? []).flatMap(node => node.enrolments.map(enrolment => refusals[String(enrolment.classId)])).filter(Boolean))];
      if (refused.length > 0) return json(refused.map(error => ({ nodeId: null, itemId: null, propertyName: null, error })), 400);
      const types = (gets['/preference/payment/type'] ?? []) as { id: number | null; type: string | null }[];
      const kind = types.find(type => type.id === sent.paymentMethodId)?.type;
      if (kind === 'Credit card') return json([{ error: 'This endpoint cannot be used for selected payment type. See submitCCPayment, submitPayment' }], 400);
      const total = (sent.contactNodes ?? []).flatMap(node => node.enrolments).reduce((sum, enrolment) => sum + (fees[String(enrolment.classId)] ?? 110), 0);
      return json({ paymentId: sent.paymentMethodId ? 9001 : null, invoice: { id: 501, invoiceNumber: 501, amountOwing: sent.paymentMethodId ? 0 : total } });
    }
    if (url === '/a/v1/checkout/updateModel' && method === 'POST') {
      const sent = (body ?? {}) as { contactNodes?: { contactId: number; enrolments: { classId: number; appliedDiscountId?: number | null }[] }[] };
      const wanted = (sent.contactNodes ?? []).flatMap(node => node.enrolments.map(enrolment => ({ contactId: node.contactId, classId: enrolment.classId, discountId: enrolment.appliedDiscountId ?? null })));
      if (wanted.some(item => item.discountId !== null && !(offers[String(item.classId)] ?? []).some(offer => offer.id === item.discountId))) return json({ message: 'java.lang.NullPointerException', status: '500' }, 500);
      const refused = [...new Set(wanted.map(item => refusals[String(item.classId)]).filter(Boolean))];
      if (refused.length > 0) return json({ id: null, propertyName: 'checkoutModel', errorMessage: refused.join(' ; ') }, 400);
      const lines = wanted.map(item => {
        const full = fees[String(item.classId)] ?? 110;
        const off = (offers[String(item.classId)] ?? []).find(offer => offer.id === item.discountId)?.percent ?? 0;
        const fee = Math.round(full * (1 - off) * 100) / 100;
        return { contactId: item.contactId, priceEachExTax: Math.round(full / 1.1 * 100) / 100, discountEachExTax: Math.round(full / 1.1 * off * 100) / 100, taxEach: Math.round((fee - fee / 1.1) * 100) / 100, finalPriceToPayIncTax: fee, enrolment: { classId: item.classId } };
      });
      return json({ paymentId: null, invoice: { amountOwing: lines.reduce((sum, line) => sum + line.finalPriceToPayIncTax, 0), invoiceLines: lines } });
    }
    // Revoking certificates, as the real service does it: a reason is required, and once is all.
    if (url === '/a/v1/list/entity/certificate/revoke' && method === 'POST') {
      const sent = (body ?? {}) as { ids?: number[]; revokeReason?: string };
      if (readOnly.includes('Certificate')) return json({ errorMessage: 'Sorry, you have no permissions to revoke certificate. Please contact your administrator' }, 403);
      for (const id of sent.ids ?? []) {
        const held = single.certificate?.[String(id)] as { revokedOn?: string | null; privateNotes?: string | null } | undefined;
        if (!held) return json({ errorMessage: 'Record with id does not exist.' }, 400);
        if (held.revokedOn) return json({ id: String(id), propertyName: 'reason', errorMessage: `Certificate with id = ${id} was revoked before.` }, 400);
        if (!sent.revokeReason?.trim()) return json({ id: String(id), propertyName: 'reason', errorMessage: 'Reason for revoking is required.' }, 400);
        held.revokedOn = '2026-12-05';
        held.privateNotes = `-- REVOKED ON 2026-12-05 BY alex@example.test --\n${sent.revokeReason.trim()}\n\n${held.privateNotes ?? ''}`;
      }
      return new Response(null, { status: 204 });
    }
    // Saving an outcome: the whole record comes back, as the real service requires. An unknown result is refused.
    if (onePath && onePath[1] === 'outcome' && method === 'PUT') {
      const held = single.outcome?.[onePath[2] ?? ''];
      const sent = (body ?? {}) as { status?: string };
      if (!held) return json({ errorMessage: 'Record with id does not exist.' }, 400);
      if (readOnly.includes('Outcome')) return json({ errorMessage: 'Sorry, you have no permissions to edit outcome. Please contact your administrator' }, 403);
      if (!sent.status || sent.status === 'Not a result') return json({ id: onePath[2], propertyName: 'status', errorMessage: 'Status is required' }, 400);
      Object.assign(held, sent);
      return new Response(null, { status: 204 });
    }
    // Adding a waiting list entry. Like the real service it answers with nothing, and refuses a second entry for the same student and course.
    if (url === '/a/v1/list/entity/waitingList' && method === 'POST') {
      const sent = (body ?? {}) as { contactId?: number; courseId?: number; studentCount?: number };
      const held = (single.waitingList ??= {});
      if (readOnly.includes('WaitingList')) return json({ errorMessage: 'Sorry, you have no permissions to create waitingList. Please contact your administrator' }, 403);
      if (waitingTrouble === 'lost') throw new TypeError('Failed to fetch');
      if (waitingTrouble && waitingTrouble !== 'saved-then-lost') return json({ id: null, propertyName: null, errorMessage: waitingTrouble }, 400);
      if (!sent.contactId) return json({ id: null, propertyName: 'studentContact', errorMessage: 'Student is required.' }, 400);
      if (!sent.studentCount || sent.studentCount <= 0) return json({ id: null, propertyName: 'studentCount', errorMessage: 'Number of students must be positive value.' }, 400);
      if (Object.values(held).some(entry => (entry as { contactId?: number }).contactId === sent.contactId && (entry as { courseId?: number }).courseId === sent.courseId)) return json({ id: null, propertyName: 'student', errorMessage: 'Waiting list for this student and course already exists!' }, 400);
      const id = 900 + Object.keys(held).length;
      held[String(id)] = { ...sent, id };
      if (waitingTrouble === 'saved-then-lost') throw new TypeError('Failed to fetch');
      return new Response(null, { status: 204 });
    }
    // Saving any other whole record, as the real services take it: the record comes back entire and replaces what is held.
    const wholePath = /^\/a\/v1\/list\/entity\/(\w+)\/(\d+)$/.exec(url);
    if (wholePath && method === 'PUT') {
      const [, service = '', key = ''] = wholePath;
      const type = service === 'courseClass' ? 'CourseClass' : service.charAt(0).toUpperCase() + service.slice(1);
      const held = service === 'courseClass' ? classes[key]?.record : single[service]?.[key];
      const trouble = putTrouble[service];
      if (!held) return json({ errorMessage: 'Record with id does not exist.' }, 400);
      if (readOnly.includes(type)) return json({ errorMessage: `Sorry, you have no permissions to edit ${service}. Please contact your administrator` }, 403);
      if (trouble === 'lost') throw new TypeError('Failed to fetch');
      if (trouble && trouble !== 'saved-then-lost') return json({ id: key, propertyName: null, errorMessage: trouble }, 400);
      for (const name of Object.keys(held)) delete (held as Record<string, unknown>)[name];
      Object.assign(held, body);
      if (trouble === 'saved-then-lost') throw new TypeError('Failed to fetch');
      return new Response(null, { status: 204 });
    }
    return json({}, 404);
  };
  return { answer, calls };
};
