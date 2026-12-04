import { seedLeads } from './blackbriar';
import { applyChange, LEAD_STATUSES, type Lead, type LeadChange, type LeadRequest } from './leads';

export type OwnerChange = Exclude<LeadChange, { type: 'received' }>;

/**
 * What the Demo Lab screens need from a lead desk. The simulation below implements it today.
 * A live adapter for EdgeDesk.Leads would implement the same four calls: `submit` maps to
 * `POST /api/forms/:key` and the rest to the owner routes, once LeadDesk offers a versioned,
 * demo-safe API (see docs/demo-lab.md).
 */
export interface LeadsGateway {
  readonly kind: 'simulated' | 'live';
  list(): Promise<Lead[]>;
  /** Saves a website request. Sending the same submissionId again returns the same lead. */
  submit(request: LeadRequest): Promise<{ leadId: string }>;
  change(change: OwnerChange): Promise<Lead[]>;
  /** Puts this visitor's demo back to its starting list. */
  reset(): Promise<Lead[]>;
}

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

interface SavedState {
  version: 1;
  leads: Lead[];
  submissions: Record<string, string>;
}

export const STORAGE_KEY = 'edgerunners-demo-lab';

type Fields = Record<string, unknown>;
const isFields = (v: unknown): v is Fields => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string';
const isTime = (v: unknown) => isText(v) && !Number.isNaN(Date.parse(v));
const isDay = (v: unknown) => isText(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isStatus = (v: unknown) => (LEAD_STATUSES as readonly unknown[]).includes(v);
const optional = (v: unknown, is: (v: unknown) => boolean) => v === undefined || is(v);

function isEvent(v: unknown): boolean {
  if (!isFields(v) || !isText(v.id) || !isTime(v.at)) return false;
  switch (v.kind) {
    case 'inquiry':
      return isText(v.text) && Array.isArray(v.answers) && v.answers.every((a) => isFields(a) && isText(a.question) && isText(a.answer));
    case 'status':
      return isStatus(v.from) && isStatus(v.to);
    case 'quote':
      return typeof v.amount === 'number';
    case 'note':
      return isText(v.text);
    default:
      return false;
  }
}

const isTask = (v: unknown) => isFields(v) && isText(v.id) && isText(v.title) && isDay(v.due) && optional(v.doneAt, isTime);

function isLead(v: unknown): v is Lead {
  return (
    isFields(v) && isText(v.id) && isText(v.name) && isText(v.job) && isStatus(v.status) && isTime(v.receivedAt) &&
    (v.source === 'website' || v.source === 'phone') && typeof v.textsOk === 'boolean' &&
    optional(v.phone, isText) && optional(v.email, isText) &&
    optional(v.quote, (q) => isFields(q) && typeof q.amount === 'number' && isTime(q.at)) &&
    Array.isArray(v.events) && v.events.every(isEvent) && Array.isArray(v.tasks) && v.tasks.every(isTask)
  );
}

/**
 * Reads what this tab saved. Anything that isn't a whole, current demo (an old shape, a hand
 * edit, a half write) gives null, so the demo starts over instead of crashing the page.
 */
function parseSaved(raw: string): SavedState | null {
  const saved: unknown = JSON.parse(raw);
  if (!isFields(saved) || saved.version !== 1) return null;
  if (!Array.isArray(saved.leads) || !saved.leads.every(isLead)) return null;
  if (!isFields(saved.submissions) || !Object.values(saved.submissions).every(isText)) return null;
  return saved as unknown as SavedState;
}

interface Options {
  /** Where this visitor's demo lives. sessionStorage keeps it to one tab; null keeps it in memory. */
  storage: KeyValueStore | null;
  now?: () => Date;
  newId?: () => string;
  /** Pause before a request "arrives", so the hand-off is visible. */
  delayMs?: number;
}

function wait(ms: number) {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}

/**
 * A lead desk that lives entirely in the visitor's browser. Nothing leaves the page, and one
 * visitor's demo can't see or reset another's, because each has its own storage.
 */
export function createSimulatedGateway({
  storage,
  now = () => new Date(),
  newId = () => crypto.randomUUID(),
  delayMs = 0,
}: Options): LeadsGateway {
  let memory: SavedState | null = null;

  const fresh = (): SavedState => ({ version: 1, leads: seedLeads(now()), submissions: {} });

  function read(): SavedState {
    if (memory) return memory;
    try {
      const raw = storage?.getItem(STORAGE_KEY);
      memory = (raw && parseSaved(raw)) || fresh();
    } catch {
      memory = fresh();
    }
    return memory;
  }

  function write(state: SavedState) {
    memory = state;
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked (some private modes): the demo keeps working in memory for this visit.
    }
  }

  return {
    kind: 'simulated',
    async list() {
      return read().leads;
    },
    async submit(request) {
      await wait(delayMs);
      const state = read();
      const existing = state.submissions[request.submissionId];
      if (existing) return { leadId: existing };
      const leadId = newId();
      const leads = applyChange(state.leads, { type: 'received', request, leadId, at: now().toISOString() });
      write({ ...state, leads, submissions: { ...state.submissions, [request.submissionId]: leadId } });
      return { leadId };
    },
    async change(change) {
      const state = read();
      const leads = applyChange(state.leads, change);
      write({ ...state, leads });
      return leads;
    },
    async reset() {
      const state = fresh();
      memory = state;
      try {
        storage?.removeItem(STORAGE_KEY);
      } catch {
        // Nothing saved to remove.
      }
      return state.leads;
    },
  };
}

/** Forgets this tab's saved demo, so a demo that failed to load can start over. */
export function clearSavedDemo() {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: nothing was saved.
  }
}

/** The visitor's own demo, kept to this browser tab. */
export function browserGateway(): LeadsGateway {
  let storage: KeyValueStore | null = null;
  try {
    storage = window.sessionStorage;
  } catch {
    storage = null;
  }
  return createSimulatedGateway({ storage, delayMs: 700 });
}
