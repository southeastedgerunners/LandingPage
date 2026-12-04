import { useId, useState } from 'react';
import SmsConsent from './SmsConsent';
import FormStatus from './FormStatus';
import Honeypot from './Honeypot';
import { FieldError, SubmitError, fieldA11y, focusFirstInvalid } from './FormMessages';
import { RESPONSE_PROMISE } from '../lib/contact';
import { formatPhone, phoneError } from '../lib/phone';
import { MAX_LENGTH } from '../lib/fieldLimits';
import { statusFor, submitLead, type SubmitStatus } from '../lib/submitLead';
import './forms.css';

interface Props {
  /** Heading level and id let the form sit in a dialog (h2) or be a page's main content (h1). */
  headingId: string;
  headingLevel?: 'h1' | 'h2';
  /** Called from the success screen's button. */
  onDone: () => void;
  /** Called once the lead is accepted, before the success screen shows. */
  onSent?: () => void;
  doneLabel?: string;
}

const EMPTY = { contactName: '', phone: '', 'bot-field': '' };
const FIELD_ORDER = ['contactName', 'phone'];

function CallRequestForm({ headingId, headingLevel = 'h2', onDone, onSent, doneLabel = 'Done' }: Props) {
  const [form, setForm] = useState(EMPTY);
  const [smsConsent, setSmsConsent] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const uid = useId();
  const Heading = headingLevel;
  const busy = status === 'submitting';

  const errors: Record<string, string | undefined> = {
    'contactName': form.contactName.trim() ? undefined : 'Enter your name.',
    'phone': phoneError(form.phone),
  };

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: name === 'phone' ? formatPhone(value) : value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setAttempted(true);
    if (Object.values(errors).some(Boolean)) {
      focusFirstInvalid(FIELD_ORDER.map((name): [string, string | undefined] => [`${uid}-${name}`, errors[name]]));
      return;
    }
    setStatus('submitting');
    const result = await submitLead('call-request', {
      ...form,
      smsConsent: smsConsent ? 'yes' : 'no',
      formType: 'quick',
      source: 'Website Call Request',
    });
    setStatus(statusFor(result));
    if (result === 'sent') {
      onSent?.();
      setForm(EMPTY);
      setSmsConsent(false);
      setAttempted(false);
    }
  }

  if (status === 'success') {
    return (
      <FormStatus
        headingId={headingId}
        headingLevel={headingLevel}
        title="Thanks, we'll call you soon"
        body={`Expect a call from SouthEast EdgeRunners ${RESPONSE_PROMISE}.`}
        doneLabel={doneLabel}
        onDone={onDone}
      />
    );
  }

  const show = (id: string) => (attempted ? errors[id] : undefined);

  return (
    <div className="lead-form">
      <div className="lead-form__header">
        <Heading id={headingId}>Request a Call</Heading>
        <p>Leave your name and number and we’ll call you back {RESPONSE_PROMISE}. The first call is free.</p>
      </div>

      <form className="lead-form__fields" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor={`${uid}-contactName`}>Your Name</label>
          <input
            id={`${uid}-contactName`} name="contactName" type="text"
            value={form.contactName} onChange={handleChange}
            required autoComplete="name" placeholder="e.g. John Smith" maxLength={MAX_LENGTH.name}
            readOnly={busy}
            {...fieldA11y(`${uid}-contactName`, errors['contactName'], attempted)}
          />
          <FieldError id={`${uid}-contactName-error`} message={show('contactName')} />
        </div>

        <div className="field">
          <label htmlFor={`${uid}-phone`}>Phone Number</label>
          <input
            id={`${uid}-phone`} name="phone" type="tel" inputMode="tel"
            value={form.phone} onChange={handleChange}
            required autoComplete="tel" placeholder="e.g. (606) 555-1234" maxLength={MAX_LENGTH.phone}
            readOnly={busy}
            {...fieldA11y(`${uid}-phone`, errors['phone'], attempted)}
          />
          <FieldError id={`${uid}-phone-error`} message={show('phone')} />
        </div>

        <SmsConsent
          id={`${uid}-consent`}
          checked={smsConsent}
          onChange={setSmsConsent}
          disabled={busy}
        />

        <Honeypot value={form['bot-field']} onChange={handleChange} />

        {status === 'error' && <SubmitError />}

        <button type="submit" className="cta-button lead-form__submit" aria-disabled={busy || undefined}>
          {busy ? 'Sending…' : 'Request a Call'}
        </button>
      </form>
    </div>
  );
}

export default CallRequestForm;
