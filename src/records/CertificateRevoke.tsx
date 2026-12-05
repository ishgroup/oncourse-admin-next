import { useId, useState, type FormEvent } from 'react';
import { ApiError } from '../api/http';
import { getCertificate, revokeCertificate, type CertificateRecord } from '../api/records';
import { Section } from './kit';

type Step = { status: 'closed' } | { status: 'open' } | { status: 'revoking' } | { status: 'refused'; message: string };

const refusal = (error: unknown): string => {
  if (!(error instanceof ApiError)) return 'The certificate could not be revoked. Nothing was changed.';
  if (error.failure === 'forbidden') return 'Your role does not allow revoking a certificate. Nothing was changed.';
  if (error.failure === 'signed-out') return 'You have been signed out. Nothing was changed.';
  if (error.failure === 'rejected') return `onCourse did not accept that${error.detail ? `: ${error.detail}` : ''} Nothing was changed.`;
  return 'onCourse could not be reached. Check the certificate before trying again.';
};

/**
 * Revoking a certificate. It cannot be undone from here, so it takes a written reason and a second, plainly
 * worded button, and says what will happen before anything is sent. `onRevoked` hands the page the certificate
 * as the server now holds it.
 */
export const CertificateRevoke = ({ value, onRevoked }: { value: CertificateRecord; onRevoked: (now: CertificateRecord) => void }) => {
  const [step, setStep] = useState<Step>({ status: 'closed' });
  const [reason, setReason] = useState('');
  const field = useId();
  if (value.revokedOn) return null;
  const busy = step.status === 'revoking';

  const revoke = (event: FormEvent) => {
    event.preventDefault();
    if (!reason.trim() || busy) return;
    setStep({ status: 'revoking' });
    revokeCertificate(value.id, reason.trim())
      // Read it back, so the page shows the date and the note exactly as the server recorded them.
      .then(() => getCertificate(String(value.id)).catch(() => ({ ...value, revokedOn: new Date().toISOString().slice(0, 10) })))
      .then(onRevoked)
      .catch((error: unknown) => setStep({ status: 'refused', message: refusal(error) }));
  };

  return (
    <Section title="Revoke this certificate">
      {step.status === 'closed' ? (
        <>
          <p className="muted">Use this when a certificate was issued in error. It cannot be undone from here.</p>
          <button type="button" className="button button-quiet" onClick={() => setStep({ status: 'open' })}>Revoke this certificate</button>
        </>
      ) : (
        <form className="result-form" onSubmit={revoke}>
          <p className="banner">
            Revoking cannot be undone from here. The certificate is marked revoked from today and its verification page stops confirming it.
            Your reason, today's date and your sign-in are added to the staff notes.
          </p>
          <label htmlFor={field}>Reason for revoking</label>
          <textarea id={field} rows={3} value={reason} onChange={event => setReason(event.target.value)} disabled={busy} required />
          {step.status === 'refused' && <p className="banner" role="alert">{step.message}</p>}
          <div className="form-actions">
            <button type="submit" className="button button-danger" disabled={!reason.trim() || busy}>{busy ? 'Revoking…' : 'Revoke certificate'}</button>
            <button type="button" className="button button-quiet" disabled={busy} onClick={() => { setStep({ status: 'closed' }); setReason(''); }}>Cancel</button>
          </div>
        </form>
      )}
    </Section>
  );
};
