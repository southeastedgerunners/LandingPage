import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import InquiryDemo from './InquiryDemo';
import { createSimulatedGateway, type LeadsGateway } from './gateway';

/** Clicks, then lets the demo's promises settle. */
async function click(element: HTMLElement) {
  await act(async () => {
    fireEvent.click(element);
  });
}

const user = { click };

async function setup(gateway: LeadsGateway = createSimulatedGateway({ storage: null })) {
  await act(async () => {
    render(<InquiryDemo gateway={gateway} />);
  });
}

async function sendSample() {
  await user.click(screen.getByRole('button', { name: 'Fill with sample details' }));
  await user.click(screen.getByRole('button', { name: 'Request a quote' }));
  await screen.findByRole('heading', { name: /Thanks, Jamie/ });
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('website inquiry demo', () => {
  it('turns a sent request into a new lead the owner can open', async () => {
    await setup();
    await sendSample();

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: /Thanks, Jamie/ }));
    expect(screen.getByRole('tab', { name: /Owner’s view.*1 new/ })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'See the owner’s view' }));

    const owner = screen.getByRole('tabpanel', { name: /Owner’s view/ });
    expect(document.activeElement).toBe(within(owner).getByRole('heading', { name: 'Jamie Collins' }));
    const firstLead = within(owner).getAllByRole('listitem')[0];
    expect(firstLead.textContent).toContain('Jamie Collins');
    expect(firstLead.textContent).toContain('New');
    expect(within(owner).getByText('2021 Subaru Outback')).toBeTruthy();
  });

  it('lets the owner book the lead, add a note and a follow-up', async () => {
    await setup();
    await sendSample();
    await user.click(screen.getByRole('button', { name: 'See the owner’s view' }));
    const owner = screen.getByRole('tabpanel', { name: /Owner’s view/ });

    await user.click(within(owner).getByRole('radio', { name: 'Booked' }));
    await user.click(within(owner).getByRole('button', { name: 'Use a sample note' }));
    await user.click(within(owner).getByRole('button', { name: 'Save note' }));
    await user.click(within(owner).getByRole('button', { name: /Add a follow-up/ }));

    expect(within(owner).getByText('Marked Booked')).toBeTruthy();
    expect(within(owner).getByText(/Texted Jamie/)).toBeTruthy();
    expect((within(owner).getByRole('checkbox', { name: /reminder text/ }) as HTMLInputElement).checked).toBe(false);
    expect(within(owner).getAllByRole('listitem')[0].textContent).toContain('Booked');
  });

  it('stamps the owner’s changes with the time of the click, not the last screen refresh', async () => {
    const arrived = new Date(2027, 2, 10, 11, 0, 0);
    const clicked = new Date(2027, 2, 10, 11, 0, 20);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(arrived);
    const gateway = createSimulatedGateway({ storage: null });
    await setup(gateway);
    await sendSample();
    await user.click(screen.getByRole('button', { name: 'See the owner’s view' }));
    const owner = screen.getByRole('tabpanel', { name: /Owner’s view/ });

    vi.setSystemTime(clicked);
    await user.click(within(owner).getByRole('radio', { name: 'Booked' }));
    await user.click(within(owner).getByRole('button', { name: 'Use a sample note' }));
    await user.click(within(owner).getByRole('button', { name: 'Save note' }));

    const jamie = (await gateway.list()).find((lead) => lead.name === 'Jamie Collins')!;
    expect(jamie.events.map((event) => [event.kind, event.at])).toEqual([
      ['inquiry', arrived.toISOString()],
      ['status', clicked.toISOString()],
      ['note', clicked.toISOString()],
    ]);
  });

  it('tells screen reader users what each owner change did', async () => {
    await setup();
    await sendSample();
    await user.click(screen.getByRole('button', { name: 'See the owner’s view' }));
    const owner = screen.getByRole('tabpanel', { name: /Owner’s view/ });

    await user.click(within(owner).getByRole('radio', { name: 'Booked' }));
    expect(screen.getByRole('status').textContent).toBe('Jamie Collins marked Booked.');

    await user.click(within(owner).getByRole('button', { name: /Add a follow-up/ }));
    await user.click(within(owner).getByRole('checkbox', { name: /reminder text/ }));
    expect(screen.getByRole('status').textContent).toBe('Follow-up done.');
  });

  it('quotes the service’s starting price when the owner marks it Quoted', async () => {
    await setup();
    await sendSample();
    await user.click(screen.getByRole('button', { name: 'See the owner’s view' }));
    const owner = screen.getByRole('tabpanel', { name: /Owner’s view/ });

    await user.click(within(owner).getByRole('radio', { name: 'Quoted' }));

    expect(within(owner).getByText('Quote sent: $249')).toBeTruthy();
  });

  it('starts over with only the sample leads and an empty form', async () => {
    await setup();
    await sendSample();
    await user.click(screen.getByRole('button', { name: 'Start over' }));

    expect(screen.getByRole('status').textContent).toContain('Demo reset');
    expect((screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement).value).toBe('');
    await user.click(screen.getByRole('tab', { name: /Owner’s view/ }));
    expect(screen.queryByText('Jamie Collins')).toBeNull();
  });

  it('explains what is missing and creates no lead when the form is empty', async () => {
    const gateway = createSimulatedGateway({ storage: null });
    const submit = vi.spyOn(gateway, 'submit');
    await setup(gateway);

    await user.click(screen.getByRole('button', { name: 'Request a quote' }));

    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));
    expect(screen.getByText('Enter a 10‑digit phone number.')).toBeTruthy();
    expect(screen.getByText('Pick the service you want.')).toBeTruthy();
    expect(submit).not.toHaveBeenCalled();
  });

  it('says so when the demo cannot save, and keeps what was typed', async () => {
    const gateway = createSimulatedGateway({ storage: null });
    vi.spyOn(gateway, 'submit').mockRejectedValue(new Error('storage gone'));
    await setup(gateway);

    await user.click(screen.getByRole('button', { name: 'Fill with sample details' }));
    await user.click(screen.getByRole('button', { name: 'Request a quote' }));

    expect((await screen.findByRole('alert')).textContent).toContain('couldn’t save that request');
    expect((screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement).value).toBe('Jamie Collins');
  });

  it('never touches the network', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await setup();
    await sendSample();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
