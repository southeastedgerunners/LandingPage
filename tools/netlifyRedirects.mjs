// Reads public/_redirects, the file Netlify takes rewrite rules from, so `vite preview` can follow the same ones.
import { pathMatches } from './netlifyHeaders.mjs';

/** The rules in a _redirects file, in order: `from to [status]` per line. Netlify's default status is 301. */
export function parseRedirects(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const [from, to, status = '301'] = line.split(/\s+/);
      return { from, to, status: Number(status) };
    });
}

/** The rule Netlify applies to a path that no file answers: the first one that covers it, or null. */
export function redirectFor(rules, path) {
  return rules.find((rule) => pathMatches(rule.from, path)) ?? null;
}
