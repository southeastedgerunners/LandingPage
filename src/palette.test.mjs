import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Read from disk: Vitest stubs CSS imports as empty strings.
const tokensCss = readFileSync(join(__dirname, 'index.css'), 'utf8');
const otherStylesheets = readdirSync(__dirname, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.css') && file !== 'index.css' && !file.includes('disabled'))
  .map((file) => [file, readFileSync(join(__dirname, file), 'utf8')]);

function token(name) {
  const match = tokensCss.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
  if (!match) throw new Error(`--${name} is not a six-digit hex token in index.css`);
  return match[1].toLowerCase();
}

function channels(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
}

function luminance(hex) {
  const [r, g, b] = channels(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// color-mix(in srgb, a p%, b) mixes the gamma-encoded channels.
function mix(a, b, p) {
  const [ca, cb] = [channels(a), channels(b)];
  return `#${ca.map((v, i) => Math.round((v * p + cb[i] * (1 - p)) * 255).toString(16).padStart(2, '0')).join('')}`;
}

describe('Neon Circuit palette', () => {
  it('uses the three brand accents', () => {
    expect(token('color-accent')).toBe('#009dff');
    expect(token('color-accent-alt')).toBe('#ff2994');
    expect(token('color-accent-warm')).toBe('#ff6500');
  });

  it('keeps raw colors in index.css so every component draws from the tokens', () => {
    for (const [file, css] of otherStylesheets) {
      expect(css.match(/#[0-9a-fA-F]{3,8}\b/g), file).toBeNull();
    }
  });

  const surfaces = ['color-background', 'color-elevated'];
  const smallText = ['color-text', 'color-muted', 'color-accent', 'color-accent-alt', 'color-error'];

  it.each(surfaces.flatMap((s) => smallText.map((t) => [t, s])))('%s on %s reads as small text (4.5:1)', (text, surface) => {
    expect(contrast(token(text), token(surface))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['color-accent', 'color-accent-alt'])('graphite button labels on %s reach 4.5:1', (fill) => {
    expect(tokensCss).toMatch(/--color-on-accent:\s*var\(--color-background\)/);
    expect(contrast(token('color-background'), token(fill))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(surfaces)('the orange marker stands out from %s (3:1 for graphics)', (surface) => {
    expect(contrast(token('color-accent-warm'), token(surface))).toBeGreaterThanOrEqual(3);
  });

  function mutedShare(name) {
    const match = tokensCss.match(new RegExp(`--${name}:\\s*color-mix\\(in srgb, var\\(--color-muted\\) (\\d+)%, var\\(--color-elevated\\)\\)`));
    if (!match) throw new Error(`--${name} is no longer a muted/elevated mix`);
    return Number(match[1]) / 100;
  }

  it('keeps field borders visible (3:1) and placeholders readable (4.5:1) on raised panels', () => {
    const muted = token('color-muted');
    const elevated = token('color-elevated');
    expect(contrast(mix(muted, elevated, mutedShare('color-field-border')), elevated)).toBeGreaterThanOrEqual(3);
    expect(contrast(mix(muted, elevated, mutedShare('color-placeholder')), elevated)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('Blackbriar Detail Co. palette', () => {
  it.each(['bb-ink', 'bb-muted', 'bb-green', 'bb-brass', 'bb-error'])('%s text reaches 4.5:1 on the paper', (text) => {
    expect(contrast(token(text), token('bb-paper'))).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps paper labels on the green button readable and field borders visible', () => {
    expect(contrast(token('bb-paper'), token('bb-green'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('bb-field-border'), token('bb-paper'))).toBeGreaterThanOrEqual(3);
  });
});
