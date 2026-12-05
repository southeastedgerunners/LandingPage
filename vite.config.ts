import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    // Worktrees under .claude/ would otherwise be collected as a second copy of the suite.
    include: ['src/**/*.test.{ts,tsx,mjs}', 'tools/**/*.test.mjs'],
    exclude: ['**/node_modules/**', '.claude/**'],
  },
});
