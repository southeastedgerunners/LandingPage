import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import IntakeForm from './IntakeForm';

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function fillTextFields() {
  fill('Your Name', 'Dana');
  fill('Business Name', 'Acme Roofing');
  fill('Phone Number', '6065551234');
  fill('Email Address', 'dana@acmeroofing.com');
  fill('How can we help?', 'Missed-call text back');
}

function fillRequired() {
  fillTextFields();
  fireEvent.click(screen.getByRole('checkbox'));
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Send intake form' }));
}

/** Lets the stubbed fetch settle and the form re-render, so a missing message fails an assertion, not a wait. */
function settle() {
  return act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('IntakeForm', () => {
  it('rejects a malformed email with a specific message and focuses that field', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    render(<IntakeForm headingId="h" onDone={() => {}} />);
    fillRequired();
    fill('Email Address', 'dana@');
    submit();
    expect(screen.getByText('Enter an email address like name@example.com.')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText('Email Address'));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('treats website and industry as optional', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);
    render(<IntakeForm headingId="h" onDone={() => {}} />);
    fillRequired();
    submit();
    expect(screen.getByLabelText('Website (optional)').getAttribute('aria-invalid')).toBeNull();
    expect(await screen.findByRole('heading', { name: /we've got it/i })).toBeTruthy();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('starts with the text-message box unchecked and not required', () => {
    render(<IntakeForm headingId="h" onDone={() => {}} />);
    const checkbox = screen.getByRole<HTMLInputElement>('checkbox');
    expect(checkbox.checked).toBe(false);
    expect(checkbox.required).toBe(false);
  });

  it('sends without text-message consent when the box is left unchecked', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);
    render(<IntakeForm headingId="h" onDone={() => {}} />);
    fillTextFields();
    submit();
    expect(await screen.findByRole('heading', { name: /we've got it/i })).toBeTruthy();
    expect(new URLSearchParams(fetchSpy.mock.calls[0][1].body).get('smsConsent')).toBe('no');
  });

  it('sends text-message consent when the box is checked', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);
    render(<IntakeForm headingId="h" onDone={() => {}} />);
    fillTextFields();
    fireEvent.click(screen.getByRole('checkbox'));
    submit();
    expect(await screen.findByRole('heading', { name: /we've got it/i })).toBeTruthy();
    expect(new URLSearchParams(fetchSpy.mock.calls[0][1].body).get('smsConsent')).toBe('yes');
  });

  it('keeps the bot-field out of sight and sends whatever a bot puts in it', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);
    render(<IntakeForm headingId="h" onDone={() => {}} />);
    const trap = screen.getByLabelText('Leave this field empty');
    expect(trap.closest('[hidden]')).not.toBeNull();
    fillTextFields();
    fireEvent.change(trap, { target: { value: 'spam' } });
    submit();
    expect(await screen.findByRole('heading', { name: /we've got it/i })).toBeTruthy();
    expect(new URLSearchParams(fetchSpy.mock.calls[0][1].body).get('bot-field')).toBe('spam');
  });

  it('marks all five required fields on an empty send, focuses the first, and sends nothing', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    render(<IntakeForm headingId="h" onDone={() => {}} />);
    submit();
    const invalid = ['Your Name', 'Business Name', 'Phone Number', 'Email Address', 'How can we help?'];
    for (const label of invalid) {
      expect(screen.getByLabelText(label).getAttribute('aria-invalid'), label).toBe('true');
    }
    expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(5);
    expect(document.activeElement).toBe(screen.getByLabelText('Your Name'));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it.each([404, 500])('shows the email fallback, keeps the input and never says thanks on a %i', async (status) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status })));
    render(<IntakeForm headingId="h" onDone={() => {}} />);
    fillRequired();
    submit();
    await settle();
    expect(screen.queryByRole('heading', { name: /we've got it/i })).toBeNull();
    const alert = screen.queryByRole('alert');
    expect(alert, 'error alert').not.toBeNull();
    expect(alert!.textContent).toMatch(/couldn’t send that/);
    expect(alert!.querySelector('a')?.getAttribute('href')).toBe('mailto:southeast.edgerunners@gmail.com');
    expect(screen.getByLabelText<HTMLInputElement>('Business Name').value).toBe('Acme Roofing');
  });

  it('shows the email fallback when the network fails outright', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    render(<IntakeForm headingId="h" onDone={() => {}} />);
    fillRequired();
    submit();
    await settle();
    expect(screen.queryByRole('heading', { name: /we've got it/i })).toBeNull();
    expect(screen.queryByRole('alert')?.textContent ?? 'no alert', 'error alert').toContain('couldn’t send that');
  });

  it('sends one request however many times the button is pressed while sending', async () => {
    const fetchSpy = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal('fetch', fetchSpy);
    render(<IntakeForm headingId="h" onDone={() => {}} />);
    fillRequired();
    const button = screen.getByRole('button', { name: 'Send intake form' });
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sending…' })).toBeTruthy());
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('labels the lead as a full intake from the website form', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', fetchSpy);
    render(<IntakeForm headingId="h" onDone={() => {}} />);
    fillRequired();
    submit();
    await screen.findByRole('heading', { name: /we've got it/i });
    const body = new URLSearchParams(fetchSpy.mock.calls[0][1].body);
    expect(body.get('form-name')).toBe('intake');
    expect(body.get('formType')).toBe('full');
    expect(body.get('source')).toBe('Website Intake Form');
  });
});
