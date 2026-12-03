import { useEffect, useRef, useState } from 'react';
import CustomerSite, { type SendPhase } from './CustomerSite';
import OwnerDesk from './OwnerDesk';
import { browserGateway, type LeadsGateway, type OwnerChange } from './gateway';
import { STATUS_LABELS, type Lead, type LeadRequest } from './leads';

type View = 'customer' | 'owner';

const WIDE = '(min-width: 1024px)';

function useMatches(query: string) {
  const [matches, setMatches] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia(query).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return matches;
}

/** Re-renders now and then so "Just now" becomes "2 min ago" while the visitor watches. */
function useNow(everyMs = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}

/** What a screen reader hears after an owner change, since the desk updates in place. */
function describeChange(change: OwnerChange, leads: Lead[]): string {
  const lead = leads.find((l) => l.id === change.leadId);
  const name = lead?.name ?? 'The lead';
  switch (change.type) {
    case 'statusChanged':
      return `${name} marked ${STATUS_LABELS[change.status]}.`;
    case 'noteAdded':
      return `Note saved on ${name}’s lead.`;
    case 'taskAdded':
      return `Follow-up added: ${change.title}.`;
    case 'taskToggled':
      return lead?.tasks.find((t) => t.id === change.taskId)?.doneAt ? 'Follow-up done.' : 'Follow-up reopened.';
  }
}

interface Props {
  gateway?: LeadsGateway;
}

/**
 * The website-inquiry demo: the visitor sends a request from a made-up business's site, then
 * works it as the owner would. On phones the two sides are tabs; from 1024px they sit side by side.
 */
function InquiryDemo({ gateway: given }: Props) {
  const [gateway] = useState(() => given ?? browserGateway());
  const [leads, setLeads] = useState<Lead[]>([]);
  const [phase, setPhase] = useState<SendPhase>('filling');
  const [sentName, setSentName] = useState<string>();
  const [newLeadId, setNewLeadId] = useState<string>();
  const [selectedId, setSelectedId] = useState<string>();
  const [view, setView] = useState<View>('customer');
  const [worked, setWorked] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [formKey, setFormKey] = useState(0);
  const [focusDetail, setFocusDetail] = useState(false);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tabs = useRef<Record<View, HTMLButtonElement | null>>({ customer: null, owner: null });
  const wide = useMatches(WIDE);
  const now = useNow();

  useEffect(() => {
    gateway.list().then(setLeads);
  }, [gateway]);

  useEffect(() => {
    if (!focusDetail) return;
    detailHeading.current?.focus();
    setFocusDetail(false);
  }, [focusDetail, view]);

  async function submit(request: LeadRequest) {
    setPhase('sending');
    try {
      const { leadId } = await gateway.submit(request);
      setLeads(await gateway.list());
      setNewLeadId(leadId);
      setSelectedId(leadId);
      setSentName(request.name);
      setPhase('sent');
      setAnnouncement(`Request sent. ${request.name} is now a new lead in the owner’s lead desk.`);
      if (wide) {
        // Bring both views' tops on screen, so the new lead is visible beside the confirmation.
        const smooth = window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches;
        stage.current?.scrollIntoView?.({ block: 'start', behavior: smooth ? 'smooth' : 'auto' });
      }
    } catch {
      setPhase('failed');
    }
  }

  async function change(ownerChange: OwnerChange) {
    try {
      const next = await gateway.change(ownerChange);
      setLeads(next);
      setAnnouncement(describeChange(ownerChange, next));
      if (ownerChange.leadId === newLeadId) setWorked(true);
    } catch {
      setAnnouncement('The demo couldn’t save that change. Try again.');
    }
  }

  function showOwner() {
    setView('owner');
    setFocusDetail(true);
  }

  async function startOver() {
    setLeads(await gateway.reset());
    setPhase('filling');
    setSentName(undefined);
    setNewLeadId(undefined);
    setSelectedId(undefined);
    setWorked(false);
    setView('customer');
    setFormKey((k) => k + 1);
    setAnnouncement('Demo reset. The lead desk is back to its three sample leads.');
  }

  function onTabKey(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const next: View = view === 'customer' ? 'owner' : 'customer';
    setView(next);
    tabs.current[next]?.focus();
  }

  const sent = phase === 'sent';
  const steps = [
    { text: 'Send a request as a customer', done: sent || Boolean(newLeadId) },
    { text: 'See it arrive in the owner’s lead desk', done: Boolean(newLeadId) && (wide || view === 'owner') },
    { text: 'Work the lead: status, note, follow-up', done: worked },
  ];

  const panel = (which: View) =>
    wide
      ? { role: 'region' as const, 'aria-labelledby': `lab-${which}-title` }
      : {
          role: 'tabpanel' as const,
          id: `lab-${which}-panel`,
          'aria-labelledby': `lab-${which}-tab`,
          hidden: view !== which,
        };

  return (
    <div className="lab">
      <ol className="lab__steps">
        {steps.map((step, i) => (
          <li key={step.text} className={step.done ? 'lab__step lab__step--done' : 'lab__step'}>
            <span className="lab__step-num" aria-hidden="true">{i + 1}</span>
            <span>
              {step.text}
              {step.done && <span className="visually-hidden"> (done)</span>}
            </span>
          </li>
        ))}
      </ol>

      {!wide && (
        <div className="lab__tabs" role="tablist" aria-label="Demo views">
          {(['customer', 'owner'] as const).map((which) => (
            <button
              key={which}
              ref={(el) => { tabs.current[which] = el; }}
              type="button"
              role="tab"
              id={`lab-${which}-tab`}
              aria-controls={`lab-${which}-panel`}
              aria-selected={view === which}
              tabIndex={view === which ? 0 : -1}
              className="lab__tab"
              onClick={() => setView(which)}
              onKeyDown={onTabKey}
            >
              {which === 'customer' ? 'Customer' : 'Owner'}
              <span className="lab__tab-more">’s view</span>
              {which === 'owner' && newLeadId && !worked && (
                <span className="lab__badge"><span className="visually-hidden">, 1 new lead</span></span>
              )}
            </button>
          ))}
        </div>
      )}

      <div className="lab__stage" ref={stage}>
        <section className="lab__panel lab__panel--customer" {...panel('customer')}>
          <h3 id="lab-customer-title" className="lab__panel-title">Customer’s view</h3>
          <CustomerSite
            key={formKey}
            phase={phase}
            sentName={sentName}
            onSubmit={submit}
            onSendAnother={() => setPhase('filling')}
            onShowOwner={wide ? undefined : showOwner}
          />
        </section>
        <section className="lab__panel lab__panel--owner" {...panel('owner')}>
          <h3 id="lab-owner-title" className="lab__panel-title">Owner’s view</h3>
          <OwnerDesk
            ref={detailHeading}
            leads={leads}
            selectedId={selectedId}
            newLeadId={newLeadId}
            now={now}
            onSelect={(id) => { setSelectedId(id); if (!wide) setFocusDetail(true); }}
            onChange={change}
          />
        </section>
      </div>

      <div className="lab__footer">
        <p className="lab__status" role="status">{announcement}</p>
        <button type="button" className="lab__reset" onClick={startOver}>Start over</button>
      </div>
    </div>
  );
}

export default InquiryDemo;
