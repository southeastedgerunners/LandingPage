import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import DemoLabPage from './DemoLabPage';

function renderPage() {
  render(
    <MemoryRouter>
      <DemoLabPage />
    </MemoryRouter>,
  );
}

describe('Demo Lab page', () => {
  it('sends visitors to the real Leads demo in the showroom', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Try the software before you talk to us.');
    expect(screen.getByRole('link', { name: 'Open the Leads demo' }).getAttribute('href')).toBe('/showroom#leads');
  });

  it('says the demo is fictional and keeps what you type in the browser', () => {
    renderPage();
    expect(screen.getByText(/Fictional demo data\. Nothing you type leaves your browser\./)).toBeTruthy();
  });
});
