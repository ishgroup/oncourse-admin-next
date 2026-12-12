import { useId, useState, type FormEvent } from 'react';
import { formatMoney } from '../lists/rules';
import { findVoucher } from './api';
import { tidyVoucherCode, voucherProblem, type DeskVoucher } from './deskRules';

type Look = { at: 'idle' } | { at: 'looking' } | { at: 'problem'; text: string };

/**
 * Gift vouchers at the front desk: a code and Apply, then what each voucher will pay. Applying a code only reads
 * the voucher. Nothing is taken from it until the enrolment is confirmed, and then the server draws it down once.
 */
export const DeskVouchers = ({ payerId, vouchers, applied, locked, onAdd, onRemove }: {
  payerId: number | undefined;
  vouchers: readonly DeskVoucher[];
  /** What each voucher will pay towards this invoice, by id. */
  applied: Readonly<Record<number, number>>;
  locked: boolean;
  onAdd: (voucher: DeskVoucher) => void;
  onRemove: (id: number) => void;
}) => {
  const ids = useId();
  const [typed, setTyped] = useState('');
  const [look, setLook] = useState<Look>({ at: 'idle' });
  const apply = (event: FormEvent) => {
    event.preventDefault();
    if (look.at === 'looking' || locked) return;
    const code = tidyVoucherCode(typed);
    if (!code) { setLook({ at: 'problem', text: 'Enter the code from the voucher: letters and numbers, with no spaces.' }); return; }
    setLook({ at: 'looking' });
    findVoucher(code).then(
      voucher => {
        const problem = voucherProblem(voucher, payerId, vouchers.map(item => item.id));
        if (problem || !voucher) { setLook({ at: 'problem', text: problem ?? 'The code you have entered was incorrect or not available.' }); return; }
        onAdd(voucher); setTyped(''); setLook({ at: 'idle' });
      },
      () => setLook({ at: 'problem', text: 'The voucher could not be looked up. Try again, or redeem it in Checkout in existing onCourse.' })
    );
  };
  return (
    <div className="desk-vouchers">
      {vouchers.length > 0 && (
        <ul className="plain-list desk-voucher-list" aria-label="Gift vouchers applied">
          {vouchers.map(voucher => {
            const pays = applied[voucher.id] ?? 0;
            return (
              <li key={voucher.id}>
                <span><strong>{voucher.name}</strong> <span className="quiet">{voucher.code}</span><br />
                  {pays > 0 ? <>Pays <strong>{formatMoney(pays)}</strong>. {formatMoney(Math.round((voucher.remaining - pays) * 100) / 100)} stays on the voucher.</> : <span className="quiet">Not needed: nothing is left to pay. It will not be touched.</span>}
                </span>
                {!locked && <button type="button" className="button button-quiet" onClick={() => onRemove(voucher.id)}>Remove<span className="visually-hidden"> voucher {voucher.code}</span></button>}
              </li>
            );
          })}
        </ul>
      )}
      {!locked && (
        <form className="desk-voucher-form" onSubmit={apply} noValidate>
          <label htmlFor={`${ids}-code`}>Gift voucher code</label>
          <div className="desk-voucher-row">
            <input className="oc-input" id={`${ids}-code`} value={typed} autoComplete="off" spellCheck={false} disabled={look.at === 'looking'} onChange={event => { setTyped(event.target.value); if (look.at === 'problem') setLook({ at: 'idle' }); }}
              aria-invalid={look.at === 'problem' ? true : undefined} aria-describedby={look.at === 'problem' ? `${ids}-problem` : undefined} />
            <button type="submit" className="oc-btn" disabled={look.at === 'looking' || typed.trim() === ''}>{look.at === 'looking' ? 'Checking…' : 'Apply'}</button>
          </div>
          {look.at === 'problem' && <p className="oc-error" id={`${ids}-problem`} role="alert">{look.text}</p>}
        </form>
      )}
    </div>
  );
};
