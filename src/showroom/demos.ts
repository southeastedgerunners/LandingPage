import pins from './pins.json';

/** What each demo lets a visitor try, in their words. The pin manifest decides which demos exist and in what order. */
const CAPTIONS = {
  leads:
    'Every request a business gets, in one list that shows who needs an answer first. Send a request as a customer, then switch to the owner’s view and work it.',
  booking:
    'Customers pick a service and a free time and book it themselves, with no account and no phone call. The owner sees the day on the desk.',
  barber:
    'A barbershop’s own app. Customers browse cuts, book and ask for advice on a style. The barber answers and books the cut from the same screens.',
};

export type DemoId = keyof typeof CAPTIONS;

export interface Demo {
  id: DemoId;
  product: string;
  commit: string;
  contractVersion: string | null;
  builtOn: string;
  caption: string;
  /** Where tools/showroom/pin.mjs installs the build; it is built with this base path. */
  path: string;
}

function isDemoId(id: string): id is DemoId {
  return Object.prototype.hasOwnProperty.call(CAPTIONS, id);
}

export const DEMOS: Demo[] = pins.modules.map((pin) => {
  if (!isDemoId(pin.id)) throw new Error(`The showroom has no caption for the pinned module "${pin.id}".`);
  return { ...pin, id: pin.id, caption: CAPTIONS[pin.id], path: `/showroom/${pin.id}/` };
});

export type BundleState = 'checking' | 'ready' | 'missing';

/**
 * Whether the pinned build of a demo is installed on this copy of the site. The pin script writes the stamp last, so
 * a stamp naming the pinned commit means a complete bundle. Without one, a host answers 404 or its fallback page.
 */
export async function findBundle(demo: Demo): Promise<Exclude<BundleState, 'checking'>> {
  try {
    const response = await fetch(`${demo.path}showroom-build.json`, { cache: 'no-store' });
    const stamp: unknown = response.ok ? await response.json() : null;
    const commit = typeof stamp === 'object' && stamp !== null ? (stamp as { commit?: unknown }).commit : undefined;
    return commit === demo.commit ? 'ready' : 'missing';
  } catch {
    return 'missing';
  }
}

/** "Dec 4, 2026" from the manifest's "2026-12-04", read as a calendar date so no time zone moves it. */
export function builtOnLabel(builtOn: string) {
  const [year, month, day] = builtOn.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
