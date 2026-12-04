import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import CallRequestForm from './CallRequestForm';

function fillTextFields() {
  fireEvent.change(screen.getByLabelText('Your Name'), { target: { value: 'Dana' } });
  fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '6065551234' } });
}

function fillValidForm() {
  fillTextFields();
  fireEvent.click(screen.getByRole('checkbox'));
}

function submitButton() {
  return screen.getByRole('button', { name: /request a call/i });
}

/** Lets the stubbed fetch settle and the form re-render, so a missing message fails an assertion, not a wait. */
function settle() {
  return act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CallRequestForm', () => {
  it('formats the phone number as it is typed', () => {
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '6065551234' } });
    expect(screen.getByLabelText<HTMLInputElement>('Phone Number').value).toBe('(606) 555-1234');
  });

  it('keeps the submit button usable and shows no errors before a send attempt', () => {
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    expect(submitButton()).toHaveProperty('disabled', false);
    expect(screen.queryByText('Enter your name.')).toBeNull();
  });

  it('on a send with gaps, marks each problem field and focuses the first one', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    fireEvent.change(screen.getByLabelText('Your Name'), { target: { value: 'Dana' } });
    fireEvent.click(submitButton());

    const phone = screen.getByLabelText('Phone Number');
    expect(phone.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(phone.getAttribute('aria-describedby')!)?.textContent)
      .toBe('Enter a 10‑digit phone number.');
    expect(screen.getByRole('checkbox').getAttribute('aria-invalid')).toBeNull();
    expect(screen.getByLabelText('Your Name').getAttribute('aria-invalid')).toBeNull();
    expect(document.activeElement).toBe(phone);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('shows the success screen after a good response and focuses its heading', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    const onDone = vi.fn();
    render(<CallRequestForm headingId="h" onDone={onDone} />);
    fillValidForm();
    fireEvent.click(submitButton());
    const done = await screen.findByRole('button', { name: 'Done' });
    // Focus moves in a React effect, which can run just after the success screen renders.
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: /call you soon/i })),
    );
    fireEvent.click(done);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('announces an error with an email fallback and keeps the input when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    fillValidForm();
    fireEvent.click(submitButton());
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/couldn’t send that/);
    expect(alert.querySelector('a')?.getAttribute('href')).toBe('mailto:southeast.edgerunners@gmail.com');
    expect(screen.getByLabelText<HTMLInputElement>('Your Name').value).toBe('Dana');
  });

  it('shows the failure alert with the email fallback and no success screen on a 404 (Netlify does not know the form)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    fillValidForm();
    fireEvent.click(submitButton());
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/couldn’t send that/);
    expect(alert.querySelector('a')?.getAttribute('href')).toBe('mailto:southeast.edgerunners@gmail.com');
    expect(screen.queryByRole('heading', { name: /call you soon/i })).toBeNull();
  });

  it('starts with the text-message box unchecked and not required', () => {
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    const checkbox = screen.getByRole<HTMLInputElement>('checkbox');
    expect(checkbox.checked).toBe(false);
    expect(checkbox.required).toBe(false);
  });

  it('sends without text-message consent when the box is left unchecked', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    fillTextFields();
    fireEvent.click(submitButton());
    expect(await screen.findByRole('heading', { name: /call you soon/i })).toBeTruthy();
    expect(new URLSearchParams(fetchSpy.mock.calls[0][1].body).get('smsConsent')).toBe('no');
  });

  it('sends text-message consent when the box is checked', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    fillTextFields();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(submitButton());
    expect(await screen.findByRole('heading', { name: /call you soon/i })).toBeTruthy();
    expect(new URLSearchParams(fetchSpy.mock.calls[0][1].body).get('smsConsent')).toBe('yes');
  });

  it('keeps the bot-field out of sight and sends whatever a bot puts in it', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    const trap = screen.getByLabelText('Leave this field empty');
    expect(trap.closest('[hidden]')).not.toBeNull();
    fillTextFields();
    fireEvent.change(trap, { target: { value: 'spam' } });
    fireEvent.click(submitButton());
    expect(await screen.findByRole('heading', { name: /call you soon/i })).toBeTruthy();
    expect(new URLSearchParams(fetchSpy.mock.calls[0][1].body).get('bot-field')).toBe('spam');
  });

  it('on a send with no name, marks the name, focuses it and sends nothing', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '6065551234' } });
    fireEvent.click(submitButton());
    const name = screen.getByLabelText('Your Name');
    expect(name.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Enter your name.')).toBeTruthy();
    expect(document.activeElement).toBe(name);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('shows the email fallback when the network fails outright', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    fillValidForm();
    fireEvent.click(submitButton());
    await settle();
    expect(screen.queryByRole('heading', { name: /call you soon/i })).toBeNull();
    expect(screen.queryByRole('alert')?.textContent ?? 'no alert', 'error alert').toContain('couldn’t send that');
  });

  it('sends one request however many times the button is pressed while sending', async () => {
    const fetchSpy = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal('fetch', fetchSpy);
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    fillValidForm();
    const button = submitButton();
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sending…' })).toBeTruthy());
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('labels the lead as a quick call request from the website', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', fetchSpy);
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    fillValidForm();
    fireEvent.click(submitButton());
    await screen.findByRole('heading', { name: /call you soon/i });
    const body = new URLSearchParams(fetchSpy.mock.calls[0][1].body);
    expect(body.get('form-name')).toBe('call-request');
    expect(body.get('formType')).toBe('quick');
    expect(body.get('source')).toBe('Website Call Request');
  });

  it('points at the area code when ten digits are typed but the area code is impossible', () => {
    render(<CallRequestForm headingId="h" onDone={() => {}} />);
    fireEvent.change(screen.getByLabelText('Your Name'), { target: { value: 'Dana' } });
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '0125551234' } });
    fireEvent.click(submitButton());
    expect(screen.getByText('Check the area code. US area codes don’t start with 0 or 1.')).toBeTruthy();
  });
});
