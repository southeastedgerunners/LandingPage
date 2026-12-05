import { act, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ShowroomPage from './ShowroomPage';
import pins from '../showroom/pins.json';
import { builtOnLabel } from '../showroom/demos';

type BundleAnswer = 'pinned build' | 'not installed' | "host's fallback page" | 'build of another commit';

/** Answers each demo's stamp request the way a host would in that situation. */
function serveBundles(answer: BundleAnswer) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const pin = pins.modules.find((entry) => url === `/showroom/${entry.id}/showroom-build.json`);
      if (!pin || answer === 'not installed') return new Response('Not found', { status: 404 });
      if (answer === "host's fallback page") {
        return new Response('<!doctype html><title>SouthEast EdgeRunners</title>', { headers: { 'content-type': 'text/html' } });
      }
      return Response.json({ id: pin.id, commit: answer === 'pinned build' ? pin.commit : '0'.repeat(40) });
    }),
  );
}

function screenWidth(px: number) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(min-width: 901px)' && px >= 901,
    addEventListener() {},
    removeEventListener() {},
  }));
}

async function renderShowroom() {
  await act(async () => {
    render(
      <MemoryRouter>
        <ShowroomPage />
      </MemoryRouter>,
    );
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('showroom', () => {
  it('frames each pinned demo on a desktop, labelled as fictional and stamped with its version', async () => {
    serveBundles('pinned build');
    screenWidth(1280);
    await renderShowroom();

    expect(pins.modules.length).toBeGreaterThan(0);
    for (const pin of pins.modules) {
      const section = within(screen.getByRole('region', { name: pin.product }));
      expect(section.getByTitle(`${pin.product} demo`).getAttribute('src')).toBe(`/showroom/${pin.id}/`);
      expect(section.getByText('Fictional demo data. Nothing you type leaves your browser.')).toBeTruthy();
      const stamp = section.getByText(/^Version /).textContent;
      expect(stamp).toContain(`Version ${pin.commit.slice(0, 7)}`);
      expect(stamp).toContain(`built ${builtOnLabel(pin.builtOn)}`);
      if (pin.contractVersion) expect(stamp).toContain(`contract ${pin.contractVersion}`);
      else expect(stamp).not.toContain('contract');
      const open = section.getByRole('link', { name: /Open full screen/ });
      expect(open.getAttribute('href')).toBe(`/showroom/${pin.id}/`);
      expect(open.getAttribute('target')).toBe('_blank');
    }
  });

  it('opens each demo on its own on a 390px phone instead of framing it', async () => {
    serveBundles('pinned build');
    screenWidth(390);
    await renderShowroom();

    expect(document.querySelector('iframe')).toBeNull();
    for (const pin of pins.modules) {
      const section = within(screen.getByRole('region', { name: pin.product }));
      expect(section.getByRole('link', { name: /Open the demo/ }).getAttribute('href')).toBe(`/showroom/${pin.id}/`);
      expect(section.getByText('Fictional demo data. Nothing you type leaves your browser.')).toBeTruthy();
    }
  });

  it.each<BundleAnswer>(['not installed', "host's fallback page", 'build of another commit'])(
    'shows a calm placeholder instead of a frame when the bundle is a %s',
    async (answer) => {
      serveBundles(answer);
      screenWidth(1280);
      await renderShowroom();

      expect(document.querySelector('iframe')).toBeNull();
      for (const pin of pins.modules) {
        const section = within(screen.getByRole('region', { name: pin.product }));
        expect(section.getByText(/isn’t available on this copy of the site/)).toBeTruthy();
        expect(section.getByRole('link', { name: 'Tell us about your business' }).getAttribute('href')).toBe('/contact');
        expect(section.queryByRole('link', { name: /Open/ })).toBeNull();
      }
    },
  );

  it('leads to the contact form', async () => {
    serveBundles('pinned build');
    screenWidth(1280);
    await renderShowroom();
    expect(screen.getByRole('link', { name: 'fill out the intake form' }).getAttribute('href')).toBe('/contact');
  });

  it('writes the build date as a calendar date', () => {
    expect(builtOnLabel('2026-12-04')).toBe('Dec 4, 2026');
  });
});
