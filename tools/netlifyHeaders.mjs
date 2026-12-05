// Reads public/_headers, the file Netlify takes response headers from, so `vite preview` can send the same ones.

/** The rules in a _headers file: a path pattern line, then indented `Name: value` lines. */
export function parseHeaders(text) {
  const rules = [];
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      rules.push({ pattern: trimmed, headers: {} });
      continue;
    }
    const colon = trimmed.indexOf(':');
    rules.at(-1).headers[trimmed.slice(0, colon).trim()] = trimmed.slice(colon + 1).trim();
  }
  return rules;
}

/** The headers sent for a path. A pattern ending in `*` covers everything under it. */
export function headersFor(rules, path) {
  const matches = ({ pattern }) => (pattern.endsWith('*') ? path.startsWith(pattern.slice(0, -1)) : path === pattern);
  return Object.assign({}, ...rules.filter(matches).map((rule) => rule.headers));
}
