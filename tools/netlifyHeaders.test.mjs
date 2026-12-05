import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { headersFor, parseHeaders } from './netlifyHeaders.mjs';

const rules = parseHeaders(readFileSync(join(__dirname, '../public/_headers'), 'utf8'));
const SAME_ORIGIN_ONLY = { 'Content-Security-Policy': "frame-ancestors 'self'", 'X-Frame-Options': 'SAMEORIGIN' };

describe('response headers from public/_headers', () => {
  it.each(['/showroom/leads/', '/showroom/booking/assets/index.js', '/showroom/barber/showroom-build.json'])(
    'lets only this site frame %s',
    (path) => {
      expect(headersFor(rules, path)).toEqual(SAME_ORIGIN_ONLY);
    },
  );

  it('sends nothing extra outside the demos', () => {
    expect(headersFor(rules, '/samples/auto-1/')).toEqual({});
  });
});
