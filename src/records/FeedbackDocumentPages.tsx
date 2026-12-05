import { getAudit, getDocument, getSurvey, type AuditRecord, type DocumentRecord, type SurveyRecord } from '../api/records';
import { ClassPeek } from './ClassPeek';
import { Fact, RecordFrame, RecordLink, Section, Standing, When } from './kit';
import { ATTACHED_TO, auditAction, documentAccess, entityInWords, feedbackStanding, recommendation, safeWebAddress } from './recordRules';

const Score = ({ label, value, outOf }: { label: string; value: number | null; outOf: number }) => (
  <Fact label={label}>{value === null || value === undefined ? null : `${value} out of ${outOf}`}</Fact>
);

export const SurveyRecordPage = () => (
  <RecordFrame<SurveyRecord> noun="piece of feedback" load={getSurvey} title={record => record.studentName ?? 'Student feedback'}>
    {value => {
      const recommends = recommendation(value.netPromoterScore);
      const tutors = Object.values(value.tutors ?? {}).filter(Boolean).join(', ');
      return (
        <>
          <div className="record-head">
            <p className="record-code">{value.className ?? 'Feedback'}</p>
            <Standing items={[...(recommends ? [recommends] : []), feedbackStanding(value)]} />
          </div>
          <div className="record-grid">
            <Section title="Scores">
              <dl className="facts">
                <Score label="Would recommend the college" value={value.netPromoterScore} outOf={10} />
                <Score label="Course" value={value.courseScore} outOf={5} />
                <Score label="Tutor" value={value.tutorScore} outOf={5} />
                <Score label="Venue" value={value.venueScore} outOf={5} />
              </dl>
            </Section>
            <Section title="Who and what">
              <dl className="facts">
                <Fact label="Student"><RecordLink entity="Contact" id={value.studentContactId}>{value.studentName}</RecordLink></Fact>
                <Fact label="Class"><RecordLink entity="CourseClass" id={value.classId}>{value.className}</RecordLink></Fact>
                <Fact label="Tutors">{tutors}</Fact>
                <Fact label="Where">{value.roomName || value.siteName ? <RecordLink entity="Room" id={value.roomId}>{[value.roomName, value.siteName].filter(Boolean).join(', ')}</RecordLink> : null}</Fact>
              </dl>
            </Section>
          </div>
          <Section title="What the student wrote">
            {value.comment ? <p className="note">{value.comment}</p> : <p className="muted">The student left no comment.</p>}
          </Section>
          {value.testimonial && <Section title="Testimonial, as edited for the website"><p className="note">{value.testimonial}</p></Section>}
          {value.classId !== null && <Section title="The class this is about"><ClassPeek id={String(value.classId)} /></Section>}
        </>
      );
    }}
  </RecordFrame>
);

export const DocumentRecordPage = () => (
  <RecordFrame<DocumentRecord> noun="document" load={getDocument} title={record => record.name ?? 'Document'}>
    {value => {
      const versions = value.versions ?? [];
      const attached = value.attachmentRelations ?? [];
      const current = versions.find(version => version.current) ?? versions[0];
      const address = safeWebAddress(current?.url);
      return (
        <>
          <div className="record-head">
            <p className="record-code">{current?.fileName}</p>
            <Standing items={[documentAccess(value), ...(value.shared ? [{ label: 'Can be attached to more than one record', tone: 'neutral' }] : [])]} />
          </div>
          <div className="record-grid">
            <Section title="The file">
              <dl className="facts">
                <Fact label="Added"><When value={value.added} /></Fact>
                <Fact label="Size">{current?.size}</Fact>
                <Fact label="Kind">{current?.mimeType}</Fact>
                <Fact label="Versions">{versions.length}</Fact>
              </dl>
              {address ? <p><a href={address} target="_blank" rel="noreferrer">Open the current file</a></p> : <p className="muted">The file has no address to open it from here.</p>}
            </Section>
            {value.description && <Section title="Description"><p className="note">{value.description}</p></Section>}
          </div>
          <Section title="Attached to" count={attached.length}>
            {attached.length === 0 ? <p className="muted">This document is not attached to any record.</p> : (
              <ul className="plain-list">
                {attached.map(item => (
                  <li key={`${item.entity}/${item.entityId}`}>
                    <RecordLink entity={ATTACHED_TO[item.entity ?? ''] ?? ''} id={item.entityId}>{item.label ?? 'Record'}</RecordLink>
                    <span className="quiet">{item.entity}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Versions" count={versions.length}>
            {versions.length === 0 ? <p className="muted">No file has been uploaded.</p> : (
              <div className="roll">
                <table className="roll-table">
                  <thead><tr><th scope="col">File</th><th scope="col">Added</th><th scope="col">By</th><th scope="col">Size</th></tr></thead>
                  <tbody>
                    {versions.map(version => (
                      <tr key={version.id}>
                        <td>{version.fileName}{version.current && <span className="mark mark-success timetable-today">Current</span>}</td>
                        <td><When value={version.added} /></td>
                        <td>{version.createdBy}</td>
                        <td>{version.size}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </>
      );
    }}
  </RecordFrame>
);

/** One entry in the audit log: who changed which record, when, and what the server noted about it. */
export const AuditRecordPage = () => (
  <RecordFrame<AuditRecord> noun="audit entry" load={getAudit} title={record => `${auditAction(record.action)}: ${entityInWords(record.entityIdentifier).toLowerCase()}`}>
    {value => (
      <>
        <div className="record-head">
          <Standing items={[{ label: auditAction(value.action), tone: /FAIL|COLLISION|DELETE/.test(value.action ?? '') ? 'attention' : 'neutral' }]} />
        </div>
        <div className="record-grid">
          <Section title="Who and when">
            <dl className="facts">
              <Fact label="By">{value.systemUser ?? 'onCourse itself, not a signed-in person'}</Fact>
              <Fact label="When"><When value={value.created} /></Fact>
            </dl>
          </Section>
          <Section title="Which record">
            <dl className="facts">
              <Fact label="Kind">{entityInWords(value.entityIdentifier)}</Fact>
              <Fact label="Record">
                <RecordLink entity={value.entityIdentifier === 'Invoice' ? 'AbstractInvoice' : value.entityIdentifier ?? ''} id={value.entityId}>
                  {value.entityId === null ? null : `Number ${value.entityId}`}
                </RecordLink>
              </Fact>
            </dl>
          </Section>
        </div>
        <Section title="What the server noted">
          {value.message ? <p className="note">{value.message}</p> : <p className="muted">Nothing was noted.</p>}
        </Section>
      </>
    )}
  </RecordFrame>
);
