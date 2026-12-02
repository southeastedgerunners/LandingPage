import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import indexHtml from '../index.html?raw';
import CallRequestForm from './components/CallRequestForm';
import IntakeForm from './components/IntakeForm';

// Netlify learns each form and its fields from the static copies in index.html,
// so each copy has to match what its React form sends.
const page = new DOMParser().parseFromString(indexHtml, 'text/html');

const forms = [
  {
    formName: 'call-request',
    Form: CallRequestForm,
    submitLabel: 'Request a Call',
    values: { 'Your Name': 'Dana', 'Phone Number': '6065551234' },
  },
  {
    formName: 'intake',
    Form: IntakeForm,
    submitLabel: 'Send intake form',
    values: {
      'Your Name': 'Dana',
      'Business Name': 'Acme Roofing',
      'Phone Number': '6065551234',
      'Email Address': 'dana@acmeroofing.com',
      'Website (optional)': 'acmeroofing.com',
      'Industry (optional)': 'Roofing',
      'How can we help?': 'Missed-call text back',
    },
  },
];

function staticForm(formName: string) {
  return page.querySelector<HTMLFormElement>(`body > form[name="${formName}"]`);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe.each(forms)('static $formName form in index.html', ({ formName, Form, submitLabel, values }) => {
  it('is marked up for Netlify with the bot-field honeypot', () => {
    const form = staticForm(formName);
    expect(form?.getAttribute('data-netlify')).toBe('true');
    expect(form?.getAttribute('netlify-honeypot')).toBe('bot-field');
  });

  it('lists exactly the fields the React form sends', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);
    render(<Form headingId="h" onDone={() => {}} />);
    for (const [label, value] of Object.entries(values)) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: submitLabel }));
    await screen.findByRole('button', { name: 'Done' });

    const sent = new URLSearchParams(fetchSpy.mock.calls[0][1].body);
    expect(sent.get('form-name')).toBe(formName);
    sent.delete('form-name');
    const listed = [...staticForm(formName)!.querySelectorAll('[name]')].map(field => field.getAttribute('name'));
    expect(listed.sort()).toEqual([...sent.keys()].sort());
  });
});
