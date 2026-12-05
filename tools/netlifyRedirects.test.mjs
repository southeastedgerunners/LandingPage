import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseRedirects, redirectFor } from './netlifyRedirects.mjs';

const rules = parseRedirects(readFileSync(join(__dirname, '../public/_redirects'), 'utf8'));
const pins = JSON.parse(readFileSync(join(__dirname, '../src/showroom/pins.json'), 'utf8')).modules;

describe('rewrites from public/_redirects', () => {
  it.each(pins.map((pin) => pin.id))('answers any address inside the %s demo with that demo’s page', (id) => {
    for (const path of [`/showroom/${id}/`, `/showroom/${id}/a-screen`, `/showroom/${id}/a/deeper/screen`]) {
      expect(redirectFor(rules, path), path).toEqual({ from: `/showroom/${id}/*`, to: `/showroom/${id}/index.html`, status: 200 });
    }
  });

  it.each(['/', '/privacy', '/showroom', '/showroom/', '/showroom/unknown/screen'])('answers %s with the site’s own page', (path) => {
    expect(redirectFor(rules, path)).toEqual({ from: '/*', to: '/index.html', status: 200 });
  });
});
