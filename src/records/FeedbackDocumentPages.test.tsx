import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { fakeServer } from '../test-server';
import { documentAccess, feedbackStanding, recommendation } from './recordRules';

afterEach(() => { vi.unstubAllGlobals(); });

const survey = { '3': { id: 3, studentContactId: 70, studentName: 'Sam Lee', netPromoterScore: 9, venueScore: 4, courseScore: 5, tutorScore: 5, visibility: 'Waiting review', testimonial: null, comment: 'Clear and well paced.', siteId: 1, siteName: 'Main campus', roomId: 4, roomName: 'Kitchen 2', classId: 200, className: 'Barista Basics BAR-3', tutors: { '50': 'Rosa Example' } } };
const documents = { '8': { id: 8, name: 'Barista workbook', description: 'Handed out in week one.', added: '2026-11-01T01:00:00.000Z', access: 'Tutors and enrolled students', shared: true, removed: false, attachedRecordsCount: 1,
  versions: [{ id: 2, added: '2026-11-20T01:00:00.000Z', current: true, createdBy: 'Alex Nguyen', fileName: 'workbook-v2.pdf', mimeType: 'application/pdf', size: '150 kb', url: 'https://files.example.test/workbook-v2.pdf', content: 'RAW-FILE-DATA', thumbnail: 'RAW-THUMBNAIL' }, { id: 1, added: '2026-11-01T01:00:00.000Z', current: false, createdBy: 'Alex Nguyen', fileName: 'workbook.pdf', mimeType: 'application/pdf', size: '140 kb', url: 'javascript:alert(1)' }],
  attachmentRelations: [{ entity: 'CourseClass', label: 'Barista Basics BAR-3', entityId: 200 }, { entity: 'Unknown', label: 'Something else', entityId: 5 }] } };
const klass = { record: { id: 200, code: '3', courseId: 9, courseCode: 'BAR', courseName: 'Barista Basics', startDateTime: null, endDateTime: null, isActive: true, isCancelled: false, isShownOnWeb: true, minimumPlaces: 6, maximumPlaces: 12, successAndQueuedEnrolmentsCount: 9, feeExcludeGST: 120 } };
const open = (path: string) => { fakeServer({ single: { survey, document: documents }, classes: { '200': klass } }); render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>); };
const region = (name: string) => screen.findByRole('region', { name });

describe('student feedback', () => {
  it('shows the scores in words, what the student wrote, and the class it is about', async () => {
    open('/list/studentFeedback/3');
    expect(await screen.findByRole('heading', { level: 1, name: 'Sam Lee' })).toBeTruthy();
    expect(screen.getAllByRole('list', { name: 'Status' })[0]?.textContent).toBe('Would recommendWaiting for review');
    expect((await region('Scores')).textContent).toContain('Would recommend the college9 out of 10');
    expect((await region('What the student wrote')).textContent).toContain('Clear and well paced.');
    const who = within(await region('Who and what'));
    expect(who.getByRole('link', { name: 'Barista Basics BAR-3' }).getAttribute('href')).toBe('/list/classes/200');
    expect(who.getByText('Rosa Example')).toBeTruthy();
    expect(await within(await region('The class this is about')).findByRole('group', { name: 'Barista Basics BAR-3' })).toBeTruthy();
  });

  it('bands a recommendation score and names where a testimonial stands', () => {
    expect([10, 8, 6, 0].map(score => recommendation(score)?.label)).toEqual(['Would recommend', 'Neutral', 'Would not recommend', 'Would not recommend']);
    expect(recommendation(null)).toBeUndefined();
    expect(feedbackStanding({ visibility: 'Public testimonial' }).label).toBe('Published as a testimonial');
  });
});

describe('a document', () => {
  it('says who can see it, links what it is attached to, and lists its versions', async () => {
    open('/list/documents/8');
    expect(await screen.findByRole('heading', { level: 1, name: 'Barista workbook' })).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Status' }).textContent).toContain('Tutors and enrolled students can see it');
    const attached = within(await region('Attached to'));
    expect(attached.getByRole('link', { name: 'Barista Basics BAR-3' }).getAttribute('href')).toBe('/list/classes/200');
    // A kind of record this client has no page for is named, not linked.
    expect(attached.queryByRole('link', { name: 'Something else' })).toBeNull();
    expect((await region('Versions')).textContent).toContain('workbook-v2.pdfCurrent');
  });

  it('opens the current file from its own address, and never shows the file data the service sends', async () => {
    open('/list/documents/8');
    const link = await screen.findByRole('link', { name: 'Open the current file' });
    expect(link.getAttribute('href')).toBe('https://files.example.test/workbook-v2.pdf');
    expect(document.body.textContent).not.toMatch(/RAW-FILE-DATA|RAW-THUMBNAIL/);
    expect(document.body.innerHTML).not.toContain('javascript:');
  });

  it('flags a document the public can see, and one in the bin', () => {
    expect(documentAccess({ access: 'Public', removed: false })).toEqual({ label: 'Anyone on the website can see it', tone: 'attention' });
    expect(documentAccess({ access: 'Public', removed: true }).label).toBe('In the bin');
    expect(documentAccess({ access: 'Private', removed: false }).label).toBe('Staff only');
  });
});

describe('an audit entry', () => {
  it('says who changed which record and when, in words, and links the record where it has a page', async () => {
    fakeServer({ single: { audit: { '5': { id: 5, message: 'Updated fields: status', action: 'UPDATE', systemUser: 'Alex Nguyen', entityId: 41, entityIdentifier: 'Outcome', created: '2026-12-05T06:11:00.000Z' }, '6': { id: 6, message: null, action: 'SCRIPT_FAILED', systemUser: null, entityId: 3, entityIdentifier: 'AssessmentClass', created: '2026-12-05T06:11:00.000Z' } } } });
    const view = render(<MemoryRouter initialEntries={['/list/auditLogging/5']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { level: 1, name: 'Changed: outcome' })).toBeTruthy();
    expect(within(await region('Which record')).getByRole('link', { name: 'Number 41' }).getAttribute('href')).toBe('/list/outcomes/41');
    expect((await region('What the server noted')).textContent).toContain('Updated fields: status');
    view.unmount();
    render(<MemoryRouter initialEntries={['/list/auditLogging/6']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { level: 1, name: 'Script failed: assessment class' })).toBeTruthy();
    expect((await region('Who and when')).textContent).toContain('onCourse itself, not a signed-in person');
    // A kind of record with no page here is named, not linked.
    expect(within(await region('Which record')).queryByRole('link')).toBeNull();
  });
});
