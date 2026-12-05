import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { headersFor, parseHeaders } from './tools/netlifyHeaders.mjs';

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

export default defineConfig({
  plugins: [react(), netlifyHeaders()],
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    // Worktrees under .claude/ would otherwise be collected as a second copy of the suite.
    include: ['src/**/*.test.{ts,tsx,mjs}', 'tools/**/*.test.mjs'],
    exclude: ['**/node_modules/**', '.claude/**'],
  },
});
