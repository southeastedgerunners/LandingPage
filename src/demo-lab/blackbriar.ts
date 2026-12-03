import type { Lead } from './leads';

// Blackbriar Detail Co. is made up. The sample site at /samples/detail-1/ uses the same name,
// services and starting prices, so the demo and the sample read as one business.

export const BUSINESS = {
  name: 'Blackbriar Detail Co.',
  domain: 'blackbriar-detail.example',
};

export interface Service {
  id: string;
  name: string;
  /** Starting price in whole dollars, used as the quote when the owner marks a lead Quoted. */
  from: number;
}

export const SERVICES: Service[] = [
  { id: 'interior', name: 'Interior reset', from: 149 },
  { id: 'exterior', name: 'Exterior wash and seal', from: 119 },
  { id: 'full', name: 'Full detail', from: 249 },
  { id: 'ceramic', name: 'Ceramic coating', from: 899 },
];

export function serviceNamed(name: string): Service | undefined {
  return SERVICES.find((service) => service.name === name);
}

/** What "Fill with sample details" types in. Every value is made up; 555-01xx numbers are reserved for fiction. */
export const SAMPLE_INQUIRY = {
  name: 'Jamie Collins',
  phone: '(606) 555-0148',
  email: 'jamie@example.com',
  vehicle: '2021 Subaru Outback',
  service: 'Full detail',
  message: 'Dog hair all over the back seats and some tree sap on the hood. Saturdays work best.',
  textsOk: true,
};

export const SAMPLE_NOTE = 'Texted Jamie. Saturday 9 AM works, bringing it by the shop.';
export const SAMPLE_FOLLOW_UP = 'Send a reminder text the day before';

const DAY = 24 * 60 * 60 * 1000;

/** The owner's list before the visitor's request arrives, dated relative to now so it always looks current. */
export function seedLeads(now: Date): Lead[] {
  const ago = (days: number, hour: number) => {
    const d = new Date(now.getTime() - days * DAY);
    d.setHours(hour, 12, 0, 0);
    return d.toISOString();
  };
  return [
    {
      id: 'seed-dana',
      name: 'Dana Whitt',
      phone: '(606) 555-0117',
      job: 'Interior reset',
      source: 'website',
      textsOk: true,
      status: 'contacted',
      receivedAt: ago(1, 16),
      events: [
        { id: 'seed-dana-1', at: ago(1, 16), kind: 'inquiry', text: 'Kids spilled a smoothie in the back. Is the stain coming out?', answers: [{ question: 'Vehicle', answer: '2018 Honda Odyssey' }] },
        { id: 'seed-dana-2', at: ago(1, 17), kind: 'status', from: 'new', to: 'contacted' },
        { id: 'seed-dana-3', at: ago(1, 17), kind: 'note', text: 'Called back. Wants a Friday drop-off.' },
      ],
      tasks: [],
    },
    {
      id: 'seed-marcus',
      name: 'Marcus Hensley',
      phone: '(606) 555-0163',
      job: 'Ceramic coating',
      source: 'phone',
      textsOk: false,
      status: 'quoted',
      receivedAt: ago(3, 10),
      quote: { amount: 899, at: ago(3, 11) },
      events: [
        { id: 'seed-marcus-1', at: ago(3, 10), kind: 'inquiry', text: 'New truck. Wants it protected before winter.', answers: [{ question: 'Vehicle', answer: '2024 Ford F-150' }] },
        { id: 'seed-marcus-2', at: ago(3, 11), kind: 'quote', amount: 899 },
        { id: 'seed-marcus-3', at: ago(3, 11), kind: 'status', from: 'new', to: 'quoted' },
      ],
      tasks: [],
    },
    {
      id: 'seed-ruth',
      name: 'Ruth Begley',
      email: 'ruth@example.com',
      job: 'Full detail',
      source: 'website',
      textsOk: true,
      status: 'won',
      receivedAt: ago(6, 9),
      events: [
        { id: 'seed-ruth-1', at: ago(6, 9), kind: 'inquiry', text: 'Selling the car next month and want it looking its best.', answers: [{ question: 'Vehicle', answer: '2016 Toyota Camry' }] },
        { id: 'seed-ruth-2', at: ago(5, 14), kind: 'status', from: 'new', to: 'won' },
      ],
      tasks: [],
    },
  ];
}
