import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import indexHtml from '../../index.html?raw';
import PrivacyPolicyPage from './PrivacyPolicyPage';

// Netlify stores exactly the fields of the static forms in index.html (staticForms.test.tsx keeps
// them in step with the React forms), so these are the fields the policy has to name.
const deployed = new DOMParser().parseFromString(indexHtml, 'text/html');

const FORM_TITLES: Record<string, string> = {
  'call-request': 'Request a Call',
  intake: 'Free Business Intake',
};

const FIELD_WORDING: Record<string, string> = {
  contactName: 'your name',
  businessName: 'your business name',
  phone: 'phone number',
  email: 'your email address',
  website: 'your website',
  industry: 'industry',
  message: 'your message',
  smsConsent: 'whether you ticked the "Text messages (optional)" box',
};

// Recorded with every submission and described once for both forms; bot-field is the empty honeypot.
const DESCRIBED_ONCE = ['formType', 'source'];
const HONEYPOT = 'bot-field';

const flat = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

function section(heading: string) {
  return flat(screen.getByRole('heading', { name: heading }).closest('section')?.textContent);
}

describe('Privacy Policy', () => {
  const staticForms = [...deployed.querySelectorAll<HTMLFormElement>('body > form[data-netlify]')];

  it('finds the deployed forms it checks', () => {
    expect(staticForms.map((form) => form.getAttribute('name'))).toEqual(Object.keys(FORM_TITLES));
  });

  it.each(staticForms.map((form) => [form.getAttribute('name')!, form] as const))(
    'names the %s form and every field it collects',
    (name, form) => {
      render(<PrivacyPolicyPage />);
      const title = FORM_TITLES[name];
      const entry = screen.getAllByRole('listitem').map((li) => flat(li.textContent)).find((text) => text.startsWith(`${title} form:`));
      expect(entry, `no "${title} form:" entry`).toBeDefined();
      for (const field of [...form.elements].map((el) => el.getAttribute('name')!)) {
        if (field === HONEYPOT) continue;
        if (DESCRIBED_ONCE.includes(field)) {
          expect(section('Information We Collect')).toContain('Each submission also records which form you used.');
          continue;
        }
        expect(FIELD_WORDING[field], `no wording for the "${field}" field`).toBeDefined();
        expect(entry).toContain(FIELD_WORDING[field]);
      }
    },
  );

  it('names Netlify as the service that stores the forms, and says how long submissions are kept', () => {
    render(<PrivacyPolicyPage />);
    expect(section('Who Handles Your Information')).toContain('Netlify hosts this website. It receives and stores what you send through our forms');
    expect(section('How Long We Keep It')).toContain('until we delete them');
  });

  it('makes no claim that the site uses cookies', () => {
    render(<PrivacyPolicyPage />);
    const paragraphs = screen.getByRole('heading', { name: 'Cookies and Tracking' }).closest('section')!.querySelectorAll('p');
    expect([...paragraphs].map((p) => flat(p.textContent))).toEqual([
      'This website does not set cookies and does not use analytics, advertising or tracking tools.',
    ]);
    expect(flat(document.body.textContent)).not.toMatch(/may use cookies|disable cookies/i);
  });
});
