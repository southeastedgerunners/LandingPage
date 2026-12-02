import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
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
});
