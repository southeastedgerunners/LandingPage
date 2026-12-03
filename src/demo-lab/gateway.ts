import { seedLeads } from './blackbriar';
import { applyChange, type Lead, type LeadChange, type LeadRequest } from './leads';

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
      const saved = raw ? (JSON.parse(raw) as SavedState) : null;
      memory = saved?.version === 1 && Array.isArray(saved.leads) ? saved : fresh();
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
