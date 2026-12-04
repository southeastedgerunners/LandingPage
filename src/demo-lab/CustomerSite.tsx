import { useId, useRef, useState, useEffect } from 'react';
import { FieldError, fieldA11y, focusFirstInvalid } from '../components/FormMessages';
import { formatPhone, phoneError } from '../lib/phone';
import { MAX_LENGTH } from '../lib/fieldLimits';
import { BUSINESS, SAMPLE_INQUIRY, SERVICES } from './blackbriar';
import { dollars } from './format';
import type { LeadRequest } from './leads';

export type SendPhase = 'filling' | 'sending' | 'sent' | 'failed';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY = { name: '', phone: '', email: '', vehicle: '', service: '', message: '', textsOk: false };
const FIELD_ORDER = ['name', 'phone', 'email', 'vehicle', 'service'] as const;

interface Props {
  phase: SendPhase;
  sentName?: string;
  onSubmit: (request: LeadRequest) => void;
  onSendAnother: () => void;
  /** Shown after sending, to move the visitor to the owner's side. Absent when both views are on screen. */
  onShowOwner?: () => void;
}

/** A miniature of Blackbriar's quote form, in Blackbriar's own look. It hands requests to the demo, never to the network. */
function CustomerSite({ phase, sentName, onSubmit, onSendAnother, onShowOwner }: Props) {
  const [form, setForm] = useState(EMPTY);
  const [attempted, setAttempted] = useState(false);
  const submissionId = useRef<string>(crypto.randomUUID());
  const doneHeading = useRef<HTMLHeadingElement>(null);
  const uid = useId();
  const busy = phase === 'sending';

  useEffect(() => {
    // Side by side, the demo scrolls both views into place itself, so focus must not scroll.
    if (phase === 'sent') doneHeading.current?.focus({ preventScroll: !onShowOwner });
  }, [phase, onShowOwner]);

  const errors: Record<(typeof FIELD_ORDER)[number], string | undefined> = {
    name: form.name.trim() ? undefined : 'Enter your name.',
    phone: phoneError(form.phone),
    email: !form.email.trim() || EMAIL_PATTERN.test(form.email.trim()) ? undefined : 'Enter an email address like name@example.com.',
    vehicle: form.vehicle.trim() ? undefined : 'Tell us the year, make and model.',
    service: form.service ? undefined : 'Pick the service you want.',
  };

  function update(name: string, value: string | boolean) {
    setForm((prev) => ({ ...prev, [name]: name === 'phone' ? formatPhone(String(value)) : value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setAttempted(true);
    if (Object.values(errors).some(Boolean)) {
      focusFirstInvalid(FIELD_ORDER.map((name): [string, string | undefined] => [`${uid}-${name}`, errors[name]]));
      return;
    }
    onSubmit({
      submissionId: submissionId.current,
      name: form.name.trim(),
      phone: form.phone,
      email: form.email.trim() || undefined,
      job: form.service,
      textsOk: form.textsOk,
      message: form.message.trim(),
      answers: [{ question: 'Vehicle', answer: form.vehicle.trim() }],
    });
  }

  function sendAnother() {
    setForm(EMPTY);
    setAttempted(false);
    submissionId.current = crypto.randomUUID();
    onSendAnother();
  }

  const show = (name: (typeof FIELD_ORDER)[number]) => (attempted ? errors[name] : undefined);
  const a11y = (name: (typeof FIELD_ORDER)[number]) => fieldA11y(`${uid}-${name}`, errors[name], attempted);

  return (
    <div className="bb">
      <div className="bb__chrome" aria-hidden="true">
        <span className="bb__dots" />
        <span className="bb__url">{BUSINESS.domain}</span>
      </div>
      <div className="bb__site">
        <p className="bb__brand">Blackbriar <span>Detail Co.</span></p>

        {phase === 'sent' ? (
          <div className="bb__done">
            <h4 ref={doneHeading} tabIndex={-1}>Thanks, {sentName?.split(' ')[0]}. We have your request.</h4>
            <p>We’ll text or call within one business day with a price range and a drop-off time.</p>
            <div className="lab-handoff">
              <p className="lab-handoff__title">What just happened</p>
              <p>
                Your request became a lead in Blackbriar’s lead desk, with every detail already filled in. Nobody
                had to copy it out of an email.
              </p>
              {!onShowOwner && <p>Look right: it’s at the top of the owner’s list.</p>}
              <div className="lab-handoff__actions">
                {onShowOwner && (
                  <button type="button" className="cta-button" onClick={onShowOwner}>
                    See the owner’s view
                  </button>
                )}
                <button type="button" className="text-link" onClick={sendAnother}>
                  Send another request
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <h4 className="bb__title">Get a quote</h4>
            <p className="bb__lead">Tell us about the car. We’ll reply with a time and a price.</p>
            <button
              type="button"
              className="lab-fill"
              onClick={() => { setForm(SAMPLE_INQUIRY); setAttempted(false); }}
              disabled={busy}
            >
              Fill with sample details
            </button>
            <form className="bb__form" onSubmit={handleSubmit} noValidate aria-label="Blackbriar quote request (practice)">
              <div className="bb__row">
                <div className="bb__field">
                  <label htmlFor={`${uid}-name`}>Name</label>
                  <input id={`${uid}-name`} name="name" autoComplete="off" maxLength={MAX_LENGTH.name} value={form.name}
                    onChange={(e) => update('name', e.target.value)} readOnly={busy} {...a11y('name')} />
                  <FieldError id={`${uid}-name-error`} message={show('name')} />
                </div>
                <div className="bb__field">
                  <label htmlFor={`${uid}-phone`}>Mobile number</label>
                  <input id={`${uid}-phone`} name="phone" type="tel" inputMode="tel" autoComplete="off"
                    placeholder="(606) 555-0100" maxLength={MAX_LENGTH.phone} value={form.phone}
                    onChange={(e) => update('phone', e.target.value)} readOnly={busy} {...a11y('phone')} />
                  <FieldError id={`${uid}-phone-error`} message={show('phone')} />
                </div>
              </div>
              <div className="bb__row">
                <div className="bb__field">
                  <label htmlFor={`${uid}-email`}>Email <span className="bb__optional">(optional)</span></label>
                  <input id={`${uid}-email`} name="email" type="email" autoComplete="off" maxLength={MAX_LENGTH.email} value={form.email}
                    onChange={(e) => update('email', e.target.value)} readOnly={busy} {...a11y('email')} />
                  <FieldError id={`${uid}-email-error`} message={show('email')} />
                </div>
                <div className="bb__field">
                  <label htmlFor={`${uid}-vehicle`}>Vehicle</label>
                  <input id={`${uid}-vehicle`} name="vehicle" autoComplete="off" placeholder="Year, make, model" maxLength={MAX_LENGTH.shortText}
                    value={form.vehicle} onChange={(e) => update('vehicle', e.target.value)} readOnly={busy} {...a11y('vehicle')} />
                  <FieldError id={`${uid}-vehicle-error`} message={show('vehicle')} />
                </div>
              </div>
              <fieldset className="bb__services" aria-describedby={show('service') ? `${uid}-service-error` : undefined}>
                <legend>Service</legend>
                <div className="bb__choices">
                  {SERVICES.map((service, i) => (
                    <label key={service.id} className="bb__choice">
                      <input
                        id={i === 0 ? `${uid}-service` : undefined}
                        type="radio" name={`${uid}-service`} value={service.name}
                        checked={form.service === service.name}
                        onChange={() => update('service', service.name)}
                        disabled={busy}
                        aria-invalid={i === 0 && show('service') ? true : undefined}
                      />
                      <span className="bb__choice-name">{service.name}</span>
                      <span className="bb__choice-price">from {dollars(service.from)}</span>
                    </label>
                  ))}
                </div>
                <FieldError id={`${uid}-service-error`} message={show('service')} />
              </fieldset>
              <div className="bb__field">
                <label htmlFor={`${uid}-message`}>Anything we should know? <span className="bb__optional">(optional)</span></label>
                <textarea id={`${uid}-message`} name="message" rows={3} maxLength={MAX_LENGTH.message} value={form.message}
                  onChange={(e) => update('message', e.target.value)} readOnly={busy} />
              </div>
              <label className="bb__check">
                <input type="checkbox" checked={form.textsOk} onChange={(e) => update('textsOk', e.target.checked)} disabled={busy} />
                <span>Text me about this request</span>
              </label>
              {phase === 'failed' && (
                <p className="bb__error" role="alert">
                  The demo couldn’t save that request. Try again, or press Start over below.
                </p>
              )}
              <button type="submit" className="bb__submit" aria-disabled={busy || undefined}>
                {busy ? 'Sending…' : 'Request a quote'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default CustomerSite;
