// The pin manifest records which commit of each EdgeDesk module the showroom shows.
// The built bundles in public/showroom/ are committed beside it (owner decision 2026-12-05). Module source is not.

/** The modules in showroom order. `repo` is the folder name of the module's repository. */
export const MODULES = [
  { id: 'leads', product: 'EdgeDesk.Leads', repo: 'LeadDesk' },
  { id: 'booking', product: 'EdgeDesk.Booking', repo: 'BookingDesk' },
  { id: 'barber', product: 'EdgeDesk.Barber', repo: 'BarberDesk' },
];

/** The file each bundle carries, written last, so the page can tell a complete bundle of the pinned commit. */
export const STAMP_FILE = 'showroom-build.json';

// Anchored, so a test or script that quotes the declaration as a string doesn't count as one.
export const CONTRACT_DECLARATION = "^export const CONTRACT_VERSION = '";
const CONTRACT_LINE = /^export const CONTRACT_VERSION = '(\d+\.\d+\.\d+)';/;

/**
 * The contract version a module declares, from the lines `git grep` found at the pinned commit.
 * A module without an API declares none, which is null. Two different values would make the stamp a guess.
 */
export function contractVersionFrom(grepOutput) {
  const versions = new Set(
    grepOutput
      .split('\n')
      .map((line) => line.match(CONTRACT_LINE)?.[1])
      .filter(Boolean),
  );
  if (versions.size > 1) throw new Error(`more than one contract version declared: ${[...versions].join(', ')}`);
  return versions.size ? [...versions][0] : null;
}

/** The manifest for these pins. A module whose commit and contract are unchanged keeps its build date, so a re-run converges. */
export function nextManifest(previous, pins, today) {
  const before = new Map((previous?.modules ?? []).map((entry) => [entry.id, entry]));
  return {
    modules: pins.map(({ id, product, commit, contractVersion }) => {
      const old = before.get(id);
      const unchanged = old && old.commit === commit && old.contractVersion === contractVersion;
      return { id, product, commit, contractVersion, builtOn: unchanged ? old.builtOn : today };
    }),
  };
}

export function serializeManifest(manifest) {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}
