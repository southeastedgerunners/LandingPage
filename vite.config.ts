import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { headersFor, parseHeaders } from './tools/netlifyHeaders.mjs';
import { parseRedirects, redirectFor } from './tools/netlifyRedirects.mjs';

// The preview sends the headers Netlify would, so a check against `vite preview` sees the production framing rules.
function netlifyHeaders(): Plugin {
  const rules = parseHeaders(readFileSync(new URL('./public/_headers', import.meta.url), 'utf8'));
  return {
    name: 'netlify-headers',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = new URL(req.url ?? '/', 'http://preview').pathname;
        for (const [name, value] of Object.entries(headersFor(rules, path))) res.setHeader(name, value);
        next();
      });
    },
  };
}

/** Whether a file answers the path, either itself or as its folder's index.html. Netlify serves it before any rewrite. */
function servesFile(outDir: string, path: string) {
  const file = join(outDir, path);
  return existsSync(file) && (statSync(file).isFile() || existsSync(join(file, 'index.html')));
}

// The preview follows the rewrites Netlify would, so a reload or deep link inside a showroom demo gets that demo's page.
function netlifyRedirects(): Plugin {
  const rules = parseRedirects(readFileSync(new URL('./public/_redirects', import.meta.url), 'utf8'));
  return {
    name: 'netlify-redirects',
    configurePreviewServer(server) {
      const redirect = rules.find((rule) => rule.status !== 200);
      if (redirect) throw new Error(`vite preview follows only 200 rewrites, and ${redirect.from} is a ${redirect.status}.`);
      const outDir = resolve(server.config.root, server.config.build.outDir);
      server.middlewares.use((req, _res, next) => {
        const url = new URL(req.url ?? '/', 'http://preview');
        const rule = servesFile(outDir, url.pathname) ? null : redirectFor(rules, url.pathname);
        if (rule) req.url = `${rule.to}${url.search}`;
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), netlifyHeaders(), netlifyRedirects()],
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    // Worktrees under .claude/ would otherwise be collected as a second copy of the suite.
    include: ['src/**/*.test.{ts,tsx,mjs}', 'tools/**/*.test.mjs'],
    exclude: ['**/node_modules/**', '.claude/**'],
  },
});
