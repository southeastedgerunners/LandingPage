// The Demo Lab's lead model. It mirrors the committed EdgeDesk.Leads contract (LeadDesk
// src/leads/types.ts and reducer.ts): the same statuses, events and tasks, and an intake
// request keyed by a client-made submission ID. Keeping the shape the same is what lets a
// real adapter replace the simulation without touching the screens.

export const LEAD_STATUSES = ['new', 'contacted', 'quoted', 'won', 'lost'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  quoted: 'Quoted',
  won: 'Booked',
  lost: 'Lost',
};

export interface Answer {
  question: string;
  answer: string;
}

export type LeadEvent =
  | { id: string; at: string; kind: 'inquiry'; text: string; answers: Answer[] }
  | { id: string; at: string; kind: 'status'; from: LeadStatus; to: LeadStatus }
  | { id: string; at: string; kind: 'quote'; amount: number }
  | { id: string; at: string; kind: 'note'; text: string };

export interface Task {
  id: string;
  title: string;
  /** YYYY-MM-DD, in the owner's day. */
  due: string;
  doneAt?: string;
}

export interface Lead {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  /** Short summary of what they want, like LeadDesk's `job`. */
  job: string;
  source: 'website' | 'phone';
  textsOk: boolean;
  status: LeadStatus;
  receivedAt: string;
  quote?: { amount: number; at: string };
  events: LeadEvent[];
  tasks: Task[];
}

/** What a website form sends: LeadDesk's LeadRequest plus the submission ID that makes a retry harmless. */
export interface LeadRequest {
  submissionId: string;
  name: string;
  phone?: string;
  email?: string;
  job: string;
  textsOk: boolean;
  message: string;
  answers: Answer[];
}

export type LeadChange =
  | { type: 'received'; request: LeadRequest; leadId: string; at: string }
  | { type: 'statusChanged'; leadId: string; id: string; at: string; status: LeadStatus; quoteAmount?: number }
  | { type: 'noteAdded'; leadId: string; id: string; at: string; text: string }
  | { type: 'taskAdded'; leadId: string; id: string; title: string; due: string }
  | { type: 'taskToggled'; leadId: string; taskId: string; at: string };

function updateLead(leads: Lead[], id: string, update: (lead: Lead) => Lead): Lead[] {
  return leads.map((lead) => (lead.id === id ? update(lead) : lead));
}

/** Applies one change. Pure: the same leads and change always give the same result. */
export function applyChange(leads: Lead[], change: LeadChange): Lead[] {
  switch (change.type) {
    case 'received': {
      if (leads.some((lead) => lead.id === change.leadId)) return leads;
      const { request } = change;
      const lead: Lead = {
        id: change.leadId,
        name: request.name,
        phone: request.phone,
        email: request.email,
        job: request.job,
        source: 'website',
        textsOk: request.textsOk,
        status: 'new',
        receivedAt: change.at,
        events: [{ id: `${change.leadId}-inquiry`, at: change.at, kind: 'inquiry', text: request.message, answers: request.answers }],
        tasks: [],
      };
      return [lead, ...leads];
    }
    case 'statusChanged':
      return updateLead(leads, change.leadId, (lead) => {
        if (lead.status === change.status) return lead;
        // As in LeadDesk, a lead is only "quoted" once it has a quote.
        if (change.status === 'quoted' && !lead.quote && change.quoteAmount === undefined) return lead;
        const events: LeadEvent[] = [...lead.events];
        let quote = lead.quote;
        if (change.status === 'quoted' && change.quoteAmount !== undefined) {
          quote = { amount: change.quoteAmount, at: change.at };
          events.push({ id: `${change.id}-quote`, at: change.at, kind: 'quote', amount: change.quoteAmount });
        }
        events.push({ id: change.id, at: change.at, kind: 'status', from: lead.status, to: change.status });
        return { ...lead, status: change.status, quote, events };
      });
    case 'noteAdded': {
      const text = change.text.trim();
      if (!text) return leads;
      return updateLead(leads, change.leadId, (lead) => ({
        ...lead,
        events: [...lead.events, { id: change.id, at: change.at, kind: 'note', text }],
      }));
    }
    case 'taskAdded':
      return updateLead(leads, change.leadId, (lead) => ({
        ...lead,
        tasks: [...lead.tasks, { id: change.id, title: change.title, due: change.due }],
      }));
    case 'taskToggled':
      return updateLead(leads, change.leadId, (lead) => ({
        ...lead,
        tasks: lead.tasks.map((task) =>
          task.id === change.taskId ? { ...task, doneAt: task.doneAt ? undefined : change.at } : task,
        ),
      }));
  }
}
