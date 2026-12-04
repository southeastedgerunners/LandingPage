import { cleanup, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ComponentType } from 'react';
import TermsPage from './TermsPage';
import CallRequestForm from '../components/CallRequestForm';
import IntakeForm from '../components/IntakeForm';

// Draft wording for owner and counsel review. A change must be deliberate.
const CONSENT =
  'Text messages from SouthEast EdgeRunners are optional. We send SMS (text) messages only to people who ' +
  'tick the "Text messages (optional)" box on our Request a Call form or our Free Business Intake form. ' +
  'The box starts unticked, and either form can be sent without it. Sending a form without ticking the box ' +
  'is not consent to texts, and we will reply by phone call or email instead.';
const AGREEMENT =
  'Ticking the SMS consent box on one of our forms means you have read and agree to these Terms and ' +
  'Conditions for text messages. Sending a form without ticking the box does not sign you up for texts.';

const flat = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

function paragraphs(heading: string) {
  const section = screen.getByRole('heading', { name: heading }).closest('section')!;
  return [...section.querySelectorAll('p')].map((p) => flat(p.textContent));
}

describe('Terms and the SMS consent box', () => {
  it('states the consent and agreement wording word for word', () => {
    render(<TermsPage />);
    expect(paragraphs('SMS Consent and Purpose')[0]).toBe(CONSENT);
    expect(paragraphs('Agreement to Terms')).toEqual([AGREEMENT]);
  });

  it('never says that sending a form is consent to texts, or texts people after a missed call', () => {
    render(<TermsPage />);
    const page = flat(document.body.textContent);
    expect(page).not.toMatch(/(submitting|sending) (a|your|our)[^.]*form[^.]*,? you (consent|agree)/i);
    expect(page).not.toMatch(/missed.call/i);
  });

  it.each<[string, ComponentType<{ headingId: string; onDone: () => void }>]>([
    ['Request a Call', CallRequestForm],
    ['Free Business Intake', IntakeForm],
  ])('describes the %s form’s box as it is: named as the Terms quote it, and unticked', (formName, Form) => {
    render(<Form headingId="h" onDone={() => {}} />);
    expect(flat(screen.getByRole('heading', { level: 2 }).textContent)).toBe(formName);
    const box = screen.getByRole<HTMLInputElement>('checkbox');
    expect(box.checked).toBe(false);
    const boxName = flat(document.getElementById(box.getAttribute('aria-describedby')!)?.textContent);
    cleanup();

    render(<TermsPage />);
    const consent = paragraphs('SMS Consent and Purpose')[0];
    expect(consent).toContain(`tick the "${boxName}" box`);
    expect(consent).toContain(`${formName} form`);
  });
});
