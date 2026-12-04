import { forwardRef, useId, useState } from 'react';
import { BUSINESS, SAMPLE_FOLLOW_UP, SAMPLE_NOTE, serviceNamed } from './blackbriar';
import { dollars, dueLabel, tomorrow, whenLabel } from './format';
import { LEAD_STATUSES, STATUS_LABELS, type Lead, type LeadEvent, type LeadStatus } from './leads';
import type { OwnerChange } from './gateway';
import { MAX_LENGTH } from '../lib/fieldLimits';

interface Props {
  leads: Lead[];
  selectedId?: string;
  newLeadId?: string;
  now: Date;
  onSelect: (id: string) => void;
  onChange: (change: OwnerChange) => void;
}

function eventText(event: LeadEvent): string {
  switch (event.kind) {
    case 'inquiry':
      return 'Request came in from the website form';
    case 'status':
      return `Marked ${STATUS_LABELS[event.to]}`;
    case 'quote':
      return `Quote sent: ${dollars(event.amount)}`;
    case 'note':
      return event.text;
  }
}

/** A miniature of an EdgeDesk lead desk, working on the visitor's own simulated leads. */
const OwnerDesk = forwardRef<HTMLHeadingElement, Props>(function OwnerDesk(
  { leads, selectedId, newLeadId, now, onSelect, onChange },
  detailHeading,
) {
  const [note, setNote] = useState('');
  const uid = useId();
  const lead = leads.find((l) => l.id === selectedId) ?? leads[0];
  const waiting = leads.filter((l) => l.status === 'new').length;
  const open = leads.filter((l) => l.status !== 'won' && l.status !== 'lost').length;
  // `now` refreshes every 30 s for the "2 min ago" labels; a change is stamped when it happens.
  const at = () => new Date().toISOString();
  const id = () => crypto.randomUUID();

  function setStatus(status: LeadStatus) {
    if (!lead) return;
    const quoteAmount = status === 'quoted' && !lead.quote ? serviceNamed(lead.job)?.from : undefined;
    onChange({ type: 'statusChanged', leadId: lead.id, id: id(), at: at(), status, quoteAmount });
  }

  function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!lead || !note.trim()) return;
    onChange({ type: 'noteAdded', leadId: lead.id, id: id(), at: at(), text: note });
    setNote('');
  }

  const inquiry = lead?.events.find((e) => e.kind === 'inquiry');

  return (
    <div className="desk">
      <div className="desk__bar">
        <p className="desk__app">Lead desk <span>· {BUSINESS.name}</span></p>
        <p className="desk__tag">Simulated</p>
      </div>

      <dl className="desk__counts">
        <div className={waiting ? 'desk__count desk__count--alert' : 'desk__count'}>
          <dt>New</dt>
          <dd>{waiting}</dd>
        </div>
        <div className="desk__count">
          <dt>Open</dt>
          <dd>{open}</dd>
        </div>
        <div className="desk__count">
          <dt>Total</dt>
          <dd>{leads.length}</dd>
        </div>
      </dl>

      <ul className="desk__list" aria-label="Leads">
        {leads.map((l) => (
          <li key={l.id} className={l.id === newLeadId ? 'desk__row desk__row--arrived' : 'desk__row'}>
            <button
              type="button"
              className="desk__lead"
              aria-current={l.id === lead?.id ? 'true' : undefined}
              onClick={() => onSelect(l.id)}
            >
              <span className={`desk__status desk__status--${l.status}`}>{STATUS_LABELS[l.status]}</span>
              <span className="desk__name">{l.name}</span>
              <span className="desk__job">{l.job}</span>
              <span className="desk__when">{whenLabel(l.receivedAt, now)}</span>
            </button>
          </li>
        ))}
      </ul>

      {lead && (
        <article className="desk__detail" aria-labelledby={`${uid}-name`}>
          <header className="desk__detail-head">
            <h4 id={`${uid}-name`} ref={detailHeading} tabIndex={-1}>{lead.name}</h4>
            <p>
              {lead.job} · {lead.source === 'website' ? 'Website form' : 'Phone call'} · {whenLabel(lead.receivedAt, now)}
            </p>
          </header>

          <dl className="desk__facts">
            {lead.phone && (<div><dt>Phone</dt><dd>{lead.phone}{lead.textsOk ? ' · OK to text' : ''}</dd></div>)}
            {lead.email && (<div><dt>Email</dt><dd>{lead.email}</dd></div>)}
            {inquiry?.kind === 'inquiry' && inquiry.answers.map((a) => (
              <div key={a.question}><dt>{a.question}</dt><dd>{a.answer}</dd></div>
            ))}
            {lead.quote && (<div><dt>Quote</dt><dd>{dollars(lead.quote.amount)}</dd></div>)}
          </dl>
          {inquiry?.kind === 'inquiry' && inquiry.text && <p className="desk__message">“{inquiry.text}”</p>}

          <fieldset className="desk__statuses">
            <legend>Status</legend>
            {LEAD_STATUSES.map((status) => (
              <label key={status} className="desk__chip">
                <input
                  type="radio"
                  name={`${uid}-status`}
                  checked={lead.status === status}
                  onChange={() => setStatus(status)}
                />
                <span>{STATUS_LABELS[status]}</span>
              </label>
            ))}
            <p className="desk__hint">Quoted adds the service’s starting price as the quote.</p>
          </fieldset>

          <form className="desk__note" onSubmit={addNote}>
            <label htmlFor={`${uid}-note`}>Add a note</label>
            <textarea id={`${uid}-note`} rows={2} maxLength={MAX_LENGTH.note} value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="desk__note-actions">
              <button type="submit" className="cta-button cta-button--compact" disabled={!note.trim()}>Save note</button>
              <button type="button" className="text-link" onClick={() => setNote(SAMPLE_NOTE)}>Use a sample note</button>
            </div>
          </form>

          <div className="desk__tasks">
            <p className="desk__label">Follow-ups</p>
            {lead.tasks.length > 0 && (
              <ul>
                {lead.tasks.map((task) => (
                  <li key={task.id}>
                    <label className="desk__task">
                      <input
                        type="checkbox"
                        checked={Boolean(task.doneAt)}
                        onChange={() => onChange({ type: 'taskToggled', leadId: lead.id, taskId: task.id, at: at() })}
                      />
                      <span>{task.title} <span className="desk__due">· {dueLabel(task.due, now)}</span></span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {!lead.tasks.some((t) => t.title === SAMPLE_FOLLOW_UP) && (
              <button
                type="button"
                className="text-link"
                onClick={() => onChange({ type: 'taskAdded', leadId: lead.id, id: id(), title: SAMPLE_FOLLOW_UP, due: tomorrow(now) })}
              >
                Add a follow-up: {SAMPLE_FOLLOW_UP.toLowerCase()}
              </button>
            )}
          </div>

          <div className="desk__timeline">
            <p className="desk__label">History</p>
            <ol>
              {[...lead.events].reverse().map((event) => (
                <li key={event.id} className={`desk__event desk__event--${event.kind}`}>
                  <span>{eventText(event)}</span>
                  <span className="desk__when">{whenLabel(event.at, now)}</span>
                </li>
              ))}
            </ol>
          </div>
        </article>
      )}
    </div>
  );
});

export default OwnerDesk;
