import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('routes', () => {
  it('shows a not-found page for removed or unknown paths', () => {
    renderAt('/estimator');
    expect(screen.getByRole('heading', { level: 1, name: 'We couldn’t find that page' })).toBeTruthy();
    expect(document.title).toBe('Page not found · SouthEast EdgeRunners');
  });

  it('offers the homepage and a call request from the not-found page', () => {
    renderAt('/estimator');
    expect(screen.getByRole('link', { name: 'Go to the homepage' }).getAttribute('href')).toBe('/');
    fireEvent.click(screen.getByRole('button', { name: 'Or request a call' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('shows the showroom at /showroom', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('Not found', { status: 404 })));
    renderAt('/showroom');
    expect(screen.getByRole('heading', { level: 1, name: 'The real apps, with made-up businesses' })).toBeTruthy();
    expect(document.title).toBe('Showroom · SouthEast EdgeRunners');
    expect(await screen.findAllByText(/isn’t available on this copy of the site/)).toHaveLength(3);
  });

  it('gives each page its own title', () => {
    renderAt('/privacy');
    expect(document.title).toBe('Privacy Policy · SouthEast EdgeRunners');
  });

  it('keeps the legal links in the footer', () => {
    renderAt('/');
    const legal = screen.getByRole('navigation', { name: 'Legal' });
    expect(legal.querySelector('a[href="/privacy"]')).toBeTruthy();
    expect(legal.querySelector('a[href="/terms"]')).toBeTruthy();
  });

  it('starts a new page at the top with focus on the main content', () => {
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    renderAt('/');
    fireEvent.click(screen.getByRole('link', { name: 'Privacy Policy' }));
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    expect(document.activeElement?.id).toBe('main');
  });

  it('sets a description for each page', () => {
    document.head.innerHTML = '<meta name="description" content="">';
    renderAt('/terms');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toMatch(/^Terms for SMS/);
  });

  it('shows the owner-content placeholders on the homepage instead of invented content', () => {
    renderAt('/');
    for (const text of [
      '[PLACEHOLDER: business phone number]',
      '[PLACEHOLDER: pricing: how projects are priced and any monthly costs]',
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.getByRole('img', { name: /placeholder for a photo/i })).toBeTruthy();
  });
});

describe('when a page fails to render', () => {
  it('shows a way forward with the email fallback instead of a blank page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Date.prototype, 'getFullYear').mockImplementation(() => {
      throw new Error('render failure');
    });
    expect(() => renderAt('/'), 'the error escapes and blanks the site').not.toThrow();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Something went wrong on this page');
    expect(screen.getByRole('link', { name: 'southeast.edgerunners@gmail.com' }).getAttribute('href'))
      .toBe('mailto:southeast.edgerunners@gmail.com');
    expect(screen.getByRole('link', { name: 'Go to the homepage' }).getAttribute('href')).toBe('/');
  });
});

describe('site navigation', () => {
  function stubScrolling() {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    return scrollIntoView;
  }

  it('names the logo link by the business name it shows', () => {
    renderAt('/privacy');
    expect(screen.getByRole('link', { name: 'SouthEast EdgeRunners' }).getAttribute('href')).toBe('/');
  });

  it('takes a visitor from another page to a homepage section and moves focus there', () => {
    const scrollIntoView = stubScrolling();
    renderAt('/privacy');
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Services' }));
    const services = screen.getByRole('region', { name: 'What we can take off your plate' });
    expect(document.activeElement).toBe(services);
    expect(scrollIntoView.mock.contexts).toContain(services);
  });

  it('opens a shared section link at that section', () => {
    stubScrolling();
    renderAt('/#about');
    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Local, and easy to reach' }));
  });

  it('offers the same section links in the footer', () => {
    renderAt('/');
    const labels = (name: string) =>
      within(screen.getByRole('navigation', { name })).getAllByRole('link').map(link => link.textContent);
    expect(labels('Site')).toEqual(['Services', 'How it works', 'Sample sites', 'About', 'Demo Lab']);
    expect(labels('Main')).toEqual(labels('Site'));
  });

  it('opens and closes the phone menu, and closes it after a link is followed', () => {
    renderAt('/privacy');
    const button = screen.getByRole('button', { name: 'Menu' });
    expect(button.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(button, { key: 'Escape' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);

    fireEvent.click(button);
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Demo Lab' }));
    expect(screen.getByRole('button', { name: 'Menu' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('closes the menu before scrolling to a section, so the heading lands at the top', () => {
    const menuOpenAtScroll: (string | null)[] = [];
    Element.prototype.scrollIntoView = vi.fn(() => {
      menuOpenAtScroll.push(document.getElementById('site-nav')!.getAttribute('data-open'));
    });
    renderAt('/privacy');
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Services' }));
    expect(menuOpenAtScroll).toEqual(['false']);
  });

  it('puts the menu links next in tab order after the Menu button', () => {
    renderAt('/');
    const tabStops = [...document.querySelectorAll<HTMLElement>('header a[href], header button')];
    const menuButton = screen.getByRole('button', { name: 'Menu' });
    const firstLink = within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('link')[0];
    expect(tabStops[tabStops.indexOf(menuButton) + 1]).toBe(firstLink);
  });

  it('closes the menu on Escape wherever focus is, and returns focus to the Menu button', () => {
    renderAt('/privacy');
    const button = screen.getByRole('button', { name: 'Menu' });
    fireEvent.click(button);
    const main = document.getElementById('main')!;
    main.focus();
    fireEvent.keyDown(main, { key: 'Escape' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });

  it('opens the Demo Lab from the main navigation', () => {
    renderAt('/');
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Demo Lab' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Try the software before you talk to us.');
    expect(screen.getByRole('link', { name: 'Open the Leads demo' }).getAttribute('href')).toBe('/showroom#leads');
  });
});
