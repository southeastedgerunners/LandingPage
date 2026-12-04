import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomePage from './HomePage';
import { FakeIntersectionObserver } from '../test/fakeIntersectionObserver';

// data-log is the contract with HomePage.css: no value shows the log complete,
// 'waiting' holds the entries back, 'playing' runs the play-in once.
function renderExample() {
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
  return screen.getByRole('figure');
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('worked example log', () => {
  it('shows complete where the browser can’t tell when it is on screen', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    expect(renderExample().hasAttribute('data-log')).toBe(false);
  });

  it('waits until half of it is on screen, then plays', () => {
    FakeIntersectionObserver.instances = [];
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
    const figure = renderExample();
    const observer = FakeIntersectionObserver.instances[0];

    expect(figure.getAttribute('data-log')).toBe('waiting');
    observer.report(true, 0.2);
    expect(figure.getAttribute('data-log')).toBe('waiting');
    observer.report(true);
    expect(figure.getAttribute('data-log')).toBe('playing');
  });
});

describe('sample sites', () => {
  it('links to the sample sites as a full page load, outside the app router', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    renderExample();
    const link = screen.getByRole('link', { name: 'Browse the sample sites' });
    expect(link.getAttribute('href')).toBe('/samples/');
    expect(screen.getByRole('heading', { level: 2, name: 'See the kind of site we build' })).toBeTruthy();
  });

  it('opens the sample a visitor taps, not the index', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    renderExample();
    const link = screen.getByRole('link', { name: 'Little Lacquer, a sample site' });
    expect(link.getAttribute('href')).toBe('/samples/salon-2/');
  });
});

describe('hero headline', () => {
  it('reads as one sentence even though its last word is styled apart', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    renderExample();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Let the busywork run itself.');
  });
});

describe('intake dialog', () => {
  const openIntake = () => fireEvent.click(screen.getAllByRole('button', { name: /intake form/i })[0]);

  function fillAndSend() {
    for (const [label, value] of [
      ['Your Name', 'Dana'],
      ['Business Name', 'Acme Roofing'],
      ['Phone Number', '6065551234'],
      ['Email Address', 'dana@acmeroofing.com'],
      ['How can we help?', 'Missed-call text back'],
    ]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    fireEvent.click(screen.getByRole('button', { name: 'Send intake form' }));
  }

  it('keeps the input when a failed send is closed with Escape and reopened', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    renderExample();
    openIntake();
    fillAndSend();
    await screen.findByRole('alert');
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    openIntake();
    expect(screen.getByLabelText<HTMLInputElement>('Business Name').value).toBe('Acme Roofing');
    expect(screen.getByLabelText<HTMLInputElement>('How can we help?').value).toBe('Missed-call text back');
  });

  it('shows a fresh form on reopening after a success closed with Escape', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 200 })));
    renderExample();
    openIntake();
    fillAndSend();
    await screen.findByRole('heading', { name: /we've got it/i });
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    openIntake();
    expect(screen.queryByRole('heading', { name: /we've got it/i })).toBeNull();
    expect(screen.getByLabelText<HTMLInputElement>('Business Name').value).toBe('');
  });
});
