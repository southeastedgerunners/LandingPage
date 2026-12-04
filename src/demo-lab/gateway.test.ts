import { describe, expect, it } from 'vitest';
import { createSimulatedGateway, STORAGE_KEY } from './gateway';
import { seedLeads } from './blackbriar';
import type { LeadRequest } from './leads';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    data,
  };
}

const NOW = new Date('2026-12-03T16:12:00');

function gateway(storage: ReturnType<typeof memoryStorage> | null) {
  let n = 0;
  return createSimulatedGateway({ storage, now: () => NOW, newId: () => `lead-${++n}` });
}

const request: LeadRequest = {
  submissionId: 'sub-1',
  name: 'Jamie Collins',
  phone: '(606) 555-0148',
  job: 'Full detail',
  textsOk: true,
  message: 'Dog hair in the back seats.',
  answers: [{ question: 'Vehicle', answer: '2021 Subaru Outback' }],
};

describe('simulated lead desk', () => {
  it('puts a website request at the top of the list as a new lead', async () => {
    const desk = gateway(memoryStorage());
    const { leadId } = await desk.submit(request);
    const [first] = await desk.list();
    expect(first).toMatchObject({ id: leadId, name: 'Jamie Collins', status: 'new', source: 'website', job: 'Full detail' });
    expect(first.events[0]).toMatchObject({ kind: 'inquiry', text: 'Dog hair in the back seats.' });
  });

  it('treats a repeated submission as the same request', async () => {
    const desk = gateway(memoryStorage());
    const a = await desk.submit(request);
    const b = await desk.submit(request);
    expect(b.leadId).toBe(a.leadId);
    expect((await desk.list()).filter((lead) => lead.name === 'Jamie Collins')).toHaveLength(1);
  });

  it('keeps each visitor separate, and a reset touches only its own visitor', async () => {
    const mine = memoryStorage();
    const theirs = memoryStorage();
    await gateway(mine).submit(request);
    await gateway(theirs).submit({ ...request, submissionId: 'sub-2', name: 'Avery Lyle' });

    await gateway(mine).reset();

    expect((await gateway(mine).list()).map((lead) => lead.name)).not.toContain('Jamie Collins');
    expect((await gateway(theirs).list()).map((lead) => lead.name)).toContain('Avery Lyle');
  });

  it('survives a reload in the same tab', async () => {
    const storage = memoryStorage();
    await gateway(storage).submit(request);
    expect(storage.data.has(STORAGE_KEY)).toBe(true);
    expect((await gateway(storage).list())[0].name).toBe('Jamie Collins');
  });

  it('records a status change, a quote and a note on the lead', async () => {
    const desk = gateway(memoryStorage());
    const { leadId } = await desk.submit(request);
    await desk.change({ type: 'statusChanged', leadId, id: 'e1', at: NOW.toISOString(), status: 'quoted', quoteAmount: 249 });
    const leads = await desk.change({ type: 'noteAdded', leadId, id: 'e2', at: NOW.toISOString(), text: 'Saturday works.' });
    const lead = leads.find((l) => l.id === leadId)!;
    expect(lead.status).toBe('quoted');
    expect(lead.quote?.amount).toBe(249);
    expect(lead.events.map((e) => e.kind)).toEqual(['inquiry', 'quote', 'status', 'note']);
  });

  it("won't mark a lead quoted without a quote, as in LeadDesk", async () => {
    const desk = gateway(memoryStorage());
    const { leadId } = await desk.submit(request);
    const leads = await desk.change({ type: 'statusChanged', leadId, id: 'e1', at: NOW.toISOString(), status: 'quoted' });
    expect(leads.find((l) => l.id === leadId)!.status).toBe('new');
  });

  it('adds a follow-up and ticks it off', async () => {
    const desk = gateway(memoryStorage());
    const { leadId } = await desk.submit(request);
    await desk.change({ type: 'taskAdded', leadId, id: 't1', title: 'Reminder text', due: '2026-12-04' });
    const leads = await desk.change({ type: 'taskToggled', leadId, taskId: 't1', at: NOW.toISOString() });
    expect(leads.find((l) => l.id === leadId)!.tasks[0].doneAt).toBe(NOW.toISOString());
  });

  it('keeps working in memory when browser storage refuses', async () => {
    const blocked = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
      removeItem: () => { throw new Error('blocked'); },
    };
    const desk = createSimulatedGateway({ storage: blocked, now: () => NOW, newId: () => 'lead-x' });
    await desk.submit(request);
    expect((await desk.list())[0].name).toBe('Jamie Collins');
    expect((await desk.reset()).map((l) => l.name)).not.toContain('Jamie Collins');
    expect((await desk.list()).map((l) => l.name)).not.toContain('Jamie Collins');
  });
});

describe('saved demo that no longer fits the model', () => {
  const seedNames = seedLeads(NOW).map((lead) => lead.name);
  const valid = () => seedLeads(NOW)[0];

  it.each([
    ['a null lead', '{"version":1,"leads":[null],"submissions":{}}'],
    ['a null lead and no submissions', '{"version":1,"leads":[null]}'],
    ['an empty lead', '{"version":1,"leads":[{}],"submissions":{}}'],
    ['an unknown status', JSON.stringify({ version: 1, leads: [{ ...valid(), status: 'archived' }], submissions: {} })],
    ['an unreadable time', JSON.stringify({ version: 1, leads: [{ ...valid(), receivedAt: 'yesterday' }], submissions: {} })],
    ['a broken event', JSON.stringify({ version: 1, leads: [{ ...valid(), events: [{ kind: 'note' }] }], submissions: {} })],
    ['a broken task', JSON.stringify({ version: 1, leads: [{ ...valid(), tasks: [{ id: 't' }] }], submissions: {} })],
    ['submissions that are not a map', JSON.stringify({ version: 1, leads: [valid()], submissions: null })],
    ['text that is not JSON', '{"version":1,'],
  ])('starts again from the sample leads when it holds %s', async (_, saved) => {
    const storage = memoryStorage();
    storage.setItem(STORAGE_KEY, saved);
    expect((await gateway(storage).list()).map((lead) => lead.name)).toEqual(seedNames);
  });

  it('keeps a saved demo that does fit', async () => {
    const storage = memoryStorage();
    await gateway(storage).submit(request);
    expect((await gateway(storage).list())[0].name).toBe('Jamie Collins');
  });
});
