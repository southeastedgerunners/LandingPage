import { describe, expect, it } from 'vitest';
import { contractVersionFrom, nextManifest, serializeManifest } from './manifest.mjs';

const LEADS = { id: 'leads', product: 'EdgeDesk.Leads', commit: 'a'.repeat(40), contractVersion: '1.1.0' };
const BARBER = { id: 'barber', product: 'EdgeDesk.Barber', commit: 'b'.repeat(40), contractVersion: null };

describe('contract version of a pinned commit', () => {
  it('reads the declared version', () => {
    expect(contractVersionFrom("export const CONTRACT_VERSION = '1.1.0';\n")).toBe('1.1.0');
  });

  it('is null for a module that declares none', () => {
    expect(contractVersionFrom('')).toBeNull();
  });

  it('ignores a line that only quotes the declaration', () => {
    const quoted = `  ['check', "export const CONTRACT_VERSION = '1.0.0';"],\nexport const CONTRACT_VERSION = '1.1.0';\n`;
    let version;
    expect(() => {
      version = contractVersionFrom(quoted);
    }).not.toThrow();
    expect(version).toBe('1.1.0');
  });

  it('refuses two different declared versions', () => {
    expect(() => contractVersionFrom("export const CONTRACT_VERSION = '1.0.0';\nexport const CONTRACT_VERSION = '1.1.0';\n")).toThrow(
      /more than one contract version/,
    );
  });
});

describe('pin manifest', () => {
  it('dates a first pin today', () => {
    expect(nextManifest(null, [LEADS, BARBER], '2026-12-04')).toEqual({
      modules: [
        { ...LEADS, builtOn: '2026-12-04' },
        { ...BARBER, builtOn: '2026-12-04' },
      ],
    });
  });

  it('is the same file when the same pins are built again on a later day', () => {
    const first = serializeManifest(nextManifest(null, [LEADS, BARBER], '2026-12-04'));
    const again = serializeManifest(nextManifest(JSON.parse(first), [LEADS, BARBER], '2026-12-09'));
    expect(again).toBe(first);
  });

  it('dates a module again when its commit moves', () => {
    const before = nextManifest(null, [LEADS, BARBER], '2026-12-04');
    const moved = nextManifest(before, [{ ...LEADS, commit: 'c'.repeat(40) }, BARBER], '2026-12-09');
    expect(moved.modules.map((entry) => entry.builtOn)).toEqual(['2026-12-09', '2026-12-04']);
  });

  it('dates a module again when its contract version changes', () => {
    const before = nextManifest(null, [LEADS], '2026-12-04');
    const bumped = nextManifest(before, [{ ...LEADS, contractVersion: '1.2.0' }], '2026-12-09');
    expect(bumped.modules[0]).toEqual({ ...LEADS, contractVersion: '1.2.0', builtOn: '2026-12-09' });
  });
});
