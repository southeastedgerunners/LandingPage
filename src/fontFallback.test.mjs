import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Read from disk: Vitest stubs CSS imports as empty strings.
const stylesheets = readdirSync(__dirname, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.css') && !file.includes('disabled'))
  .map((file) => [file, readFileSync(join(__dirname, file), 'utf8')]);

const rules = stylesheets.flatMap(([file, css]) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
    where: `${file}: ${selector.trim()}`,
    body,
  })),
);

describe('Archivo fallback faces', () => {
  it('pairs each condensed rule with the fallback scaled to that width', () => {
    const condensed = rules.filter((rule) => /font-stretch:\s*var\(--stretch-/.test(rule.body));
    expect(condensed.length).toBeGreaterThan(0);
    for (const rule of condensed) {
      const role = rule.body.match(/font-stretch:\s*var\(--stretch-([a-z]+)\)/)[1];
      expect(rule.body, rule.where).toMatch(new RegExp(`font-family:\\s*var\\(--font-${role}\\)`));
    }
  });

  it('declares a size-adjusted face for every family the tokens name', () => {
    const tokens = readFileSync(join(__dirname, 'index.css'), 'utf8');
    const named = [...tokens.matchAll(/--font-[a-z]+:\s*'Archivo Variable',\s*'([^']+)'/g)].map((m) => m[1]);
    expect(named).toEqual(['Archivo Fallback', 'Archivo Heading Fallback', 'Archivo Display Fallback']);
    for (const family of named) {
      const faces = rules.filter((rule) => rule.body.includes(`font-family: '${family}'`));
      expect(faces.length, family).toBeGreaterThan(0);
      for (const face of faces) expect(face.body, family).toMatch(/size-adjust:\s*\d+%/);
    }
  });
});
