import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import SmsConsent from './SmsConsent';

// The wording is the A2P consent record (SMS_CONSENT_COMPLIANCE.md). A change must be deliberate.
const CONSENT_TEXT =
  'I agree to receive SMS messages from SouthEast EdgeRunners regarding my inquiry, including updates, ' +
  'reminders, and follow-ups. Message frequency may vary. Message and data rates may apply. ' +
  'Reply STOP to opt out. Privacy Policy';

describe('SmsConsent', () => {
  it('shows the reviewed consent wording word for word', () => {
    render(<SmsConsent id="c" checked={false} onChange={() => {}} />);
    expect(screen.getByRole<HTMLInputElement>('checkbox').labels?.[0].textContent).toBe(CONSENT_TEXT);
  });

  it('links the consent to the privacy policy', () => {
    render(<SmsConsent id="c" checked={false} onChange={() => {}} />);
    expect(screen.getByRole('link', { name: 'Privacy Policy' }).getAttribute('href')).toBe('/privacy');
  });
});
