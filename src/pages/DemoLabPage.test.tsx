import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DemoLabPage from './DemoLabPage';
import { STORAGE_KEY } from '../demo-lab/gateway';
import { seedLeads } from '../demo-lab/blackbriar';

async function renderPage() {
  await act(async () => {
    render(
      <MemoryRouter>
        <DemoLabPage />
      </MemoryRouter>,
    );
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe('Demo Lab page', () => {
  it('shows the sample leads when this tab saved a demo that no longer fits', async () => {
    sessionStorage.setItem(STORAGE_KEY, '{"version":1,"leads":[null]}');
    await renderPage();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Try the software before you talk to us.');
    for (const name of seedLeads(new Date()).map((lead) => lead.name)) {
      expect(screen.getAllByText(name).length, name).toBeGreaterThan(0);
    }
  });

  it('keeps the page and offers Start over when the demo itself fails, and Start over brings it back', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const randomUUID = vi.spyOn(crypto, 'randomUUID').mockImplementation(() => {
      throw new Error('crypto.randomUUID is unavailable');
    });
    sessionStorage.setItem(STORAGE_KEY, '{"version":1,"leads":[],"submissions":{}}');
    const escaped = await renderPage().then(() => undefined, (error: unknown) => error);
    expect(escaped, 'the error escapes and blanks the site').toBeUndefined();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Try the software before you talk to us.');
    expect(screen.getByRole('alert').textContent).toMatch(/demo stopped working/);
    expect(consoleError).toHaveBeenCalled();

    randomUUID.mockRestore();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    });
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(screen.getByRole('form', { name: /quote request \(practice\)/ })).toBeTruthy();
  });
});
