// Homepage copy. Plain owner language first; tool names go in supporting lines.
// Nothing here may claim results, clients or numbers we can't show (see PRODUCT.md).

// ── Hero ──────────────────────────────────────────────────────────────────────

export const heroTitle = 'Let the busywork run itself.';

export const heroLead =
  'We build websites, automations and custom business software for small businesses in Southeastern Kentucky, set up once and running every day.';

// ── Worked example (illustrative, labelled as such on the page) ───────────────

export type ExampleTone = 'alert' | 'step' | 'outcome';

export interface ExampleStep {
  time: string;
  event: string;
  detail: string;
  tone: ExampleTone;
}

export const exampleSteps: ExampleStep[] = [
  { time: '4:55 PM', event: 'Missed call', detail: '(606) 555-0142, while you were on a roof', tone: 'alert' },
  {
    time: '4:55 PM',
    event: 'Text sent automatically',
    detail: '“Sorry we missed you! Reply with a good time and we’ll call you back.”',
    tone: 'step',
  },
  { time: '4:58 PM', event: 'Customer replied', detail: '“Tomorrow morning works.”', tone: 'step' },
  {
    time: '4:58 PM',
    event: 'Booked',
    detail: 'Thursday, 9:00 AM. On\u00a0your calendar, in your lead list, reminder scheduled.',
    tone: 'outcome',
  },
];

export const exampleCaption =
  'An example of a missed-call text-back we set up. Times and messages are illustrative.';

// ── Services, grouped by the outcome an owner cares about ────────────────────

export interface Service {
  name: string;
  description: string;
}

export interface ServiceGroup {
  outcome: string;
  summary: string;
  services: Service[];
}

export const serviceGroups: ServiceGroup[] = [
  {
    outcome: 'Get found and look the part',
    summary: 'A place online that brings in work and looks as professional as you are.',
    services: [
      { name: 'Websites', description: 'Fast, clear sites built to turn visitors into calls and requests.' },
      { name: 'Branding', description: 'Logo, colors and simple brand guidelines, made by people, not templates.' },
      { name: 'Facebook ads', description: 'Ads aimed at the people near you, with every reply landing in your lead list.' },
    ],
  },
  {
    outcome: 'Never let a lead go cold',
    summary: 'Every call, form and message gets an answer, even when you’re busy.',
    services: [
      { name: 'Lead list and auto-texting', description: 'Every call, form and message lands in one list, and follow-up texts go out until they book.' },
      { name: 'Workflow automation', description: 'Your apps pass details to each other, so nobody copies the same information twice.' },
    ],
  },
  {
    outcome: 'Get paid and get reviewed',
    summary: 'The end of the job takes care of itself.',
    services: [
      { name: 'QuickBooks automation', description: 'Invoices, payment reminders and expense syncing without the data entry.' },
      { name: 'Reviews and reputation', description: 'Ask for a Google or Facebook review after every job and keep an eye on mentions.' },
    ],
  },
  {
    outcome: 'Software that fits how you work',
    summary: 'When an off-the-shelf app doesn’t fit, we build one that does.',
    services: [
      { name: 'Custom business apps', description: 'Lead desks, booking tools and owner dashboards, built around the way your business runs.' },
      { name: 'AI assistants', description: 'Chat and document tools that answer common questions and sort paperwork.' },
    ],
  },
];

// ── How it works ──────────────────────────────────────────────────────────────

export interface Step {
  title: string;
  description: string;
}

export const steps: Step[] = [
  {
    title: 'We talk through your week',
    description: 'On a free call we find the jobs that eat your time: chasing leads, booking, invoicing, reviews.',
  },
  {
    title: 'We build it around your tools',
    description: 'We connect what you already use, your phone, calendar, website and QuickBooks, and set up what’s missing.',
  },
  {
    title: 'It runs, and you get the hours back',
    description: 'Leads get a reply, appointments get booked, invoices go out. You get back to the work.',
  },
];

export const demoLab = {
  title: 'Try it before you call',
  lead: 'Send a request as a customer, then switch to the owner’s side and see it waiting in the real lead desk, with a made-up business. It takes about a minute, and nothing you type leaves your browser.',
  linkLabel: 'Open the Demo Lab',
  href: '/demo-lab',
  /** Each demo app on its own. They are separate builds under /showroom/, not routes of this site. */
  demos: [
    { label: 'Leads demo', href: '/showroom/leads/' },
    { label: 'Booking demo', href: '/showroom/booking/' },
    { label: 'Barbershop customer site', href: '/showroom/barber/' },
    { label: 'Barbershop staff app', href: '/showroom/barber/desk' },
  ],
};

export const sampleSites = {
  title: 'See the kind of site we build',
  lead: 'Eight sample sites for made-up local shops, salons and farms. Each one has its own look, and each one works on a phone first.',
  linkLabel: 'Browse the sample sites',
  href: '/samples/',
  previews: [
    { slug: 'auto-3', name: 'Tolliver Tire & Wrecker' },
    { slug: 'salon-2', name: 'Little Lacquer' },
    { slug: 'farm-2', name: 'Sundog Farm Collective' },
    { slug: 'auto-2', name: 'Hollan’s Garage' },
  ],
};

export const homeSections = {
  services: { id: 'services', label: 'Services' },
  process: { id: 'how-it-works', label: 'How it works' },
  samples: { id: 'sample-sites', label: 'Sample sites' },
  about: { id: 'about', label: 'About' },
} as const;
