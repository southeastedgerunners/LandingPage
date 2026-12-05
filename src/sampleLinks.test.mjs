import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SAMPLES = join(__dirname, '../public/samples');
const sampleSites = readdirSync(SAMPLES).filter((name) => existsSync(join(SAMPLES, name, 'index.html')));

function page(...path) {
  return new DOMParser().parseFromString(readFileSync(join(SAMPLES, ...path), 'utf8'), 'text/html');
}

describe('links between the samples and the studio', () => {
  it('finds all eight samples', () => {
    expect(sampleSites).toHaveLength(8);
  });

  it.each(sampleSites)('%s credits SouthEast EdgeRunners with a link back to the home page', (sample) => {
    const credits = [...page(sample, 'index.html').querySelectorAll('a[href="/"]')].filter(
      (link) => link.textContent.trim() === 'SouthEast EdgeRunners' && /Designed by\s*$/.test(link.previousSibling?.textContent ?? ''),
    );
    expect(credits).toHaveLength(1);
  });

  it('the samples index links to the showroom', () => {
    const links = [...page('index.html').querySelectorAll('a')].map((link) => link.getAttribute('href'));
    expect(links).toContain('/showroom');
  });
});
