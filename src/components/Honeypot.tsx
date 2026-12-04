import { MAX_LENGTH } from '../lib/fieldLimits';

interface Props {
  value: string;
  onChange: React.ChangeEventHandler<HTMLInputElement>;
}

/**
 * Spam trap shared by both lead forms: Netlify discards a submission that fills it in.
 * Hidden with `hidden` (display: none), not moved off screen, so browser autofill
 * can't fill it and silently lose a real lead.
 */
function Honeypot({ value, onChange }: Props) {
  return (
    <div hidden>
      <label>
        Leave this field empty
        <input name="bot-field" type="text" value={value} onChange={onChange} tabIndex={-1} autoComplete="off" maxLength={MAX_LENGTH.shortText} />
      </label>
    </div>
  );
}

export default Honeypot;
