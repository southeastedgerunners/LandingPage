import './LegalPage.css';
import { usePageTitle } from '../lib/usePageTitle';
import EmailLink from '../components/EmailLink';
import Placeholder from '../components/Placeholder';

function TermsPage() {
  usePageTitle('Terms and Conditions', 'Terms for SMS messages and website forms from SouthEast EdgeRunners: consent, frequency, rates, and how to opt out.');
  return (
    <article className="legal">
      <header className="legal__header">
        <h1>Terms and Conditions</h1>
        <p className="legal__updated">Last updated: December 2026</p>
      </header>

      {/* TODO(legal): the SMS consent and agreement sections are a draft from 2026-12-04 for owner
          and counsel review before release (docs/release-checklist.md). TermsPage.test.tsx pins them. */}
      <div className="legal__body">
        <section className="legal__section">
          <h2>SMS Consent and Purpose</h2>
          <p>
            Text messages from SouthEast EdgeRunners are optional. We send SMS (text) messages only
            to people who tick the "Text messages (optional)" box on our Request a Call form or our
            Free Business Intake form. The box starts unticked, and either form can be sent without
            it. Sending a form without ticking the box is not consent to texts, and we will reply by
            phone call or email instead.
          </p>
          <p>If you tick the box, our messages are about your inquiry and may include:</p>
          <ul>
            <li>Responses to your inquiries</li>
            <li>Service updates and follow-ups</li>
            <li>Appointment scheduling and reminders</li>
          </ul>
        </section>

        <section className="legal__section">
          <h2>Message Frequency</h2>
          <p>
            Message frequency may vary depending on your interaction with our services. You will
            only receive messages related to your submitted inquiry or ongoing business relationship
            with us.
          </p>
        </section>

        <section className="legal__section">
          <h2>Message and Data Rates</h2>
          {/* TODO(legal): the "Message and data rates" sentence is stated twice in this paragraph.
              Owner is updating the wording; do not edit it here. */}
          <p>
            Message and data rates may apply based on your mobile carrier plan. Message and data
            rates may be charged by your wireless carrier. We are not responsible for any carrier
            charges incurred.{' '}
            <Placeholder>duplicated "Message and data rates" wording to be updated</Placeholder>
          </p>
        </section>

        <section className="legal__section">
          <h2>Opt-Out Instructions</h2>
          <p>
            You can opt out of receiving SMS messages at any time by replying <strong>STOP</strong>{' '}
            to any message. After opting out, you will receive a one-time confirmation message,
            and no further messages will be sent from us unless you opt back in.
          </p>
        </section>

        <section className="legal__section">
          <h2>Help Instructions</h2>
          <p>
            For assistance or questions about our messaging, reply <strong>HELP</strong> to any
            message or contact us at{' '}
            <EmailLink className="legal__link" />
            .
          </p>
        </section>

        <section className="legal__section">
          <h2>Privacy and Data Handling</h2>
          <p>
            Your personal information, including your phone number, will be handled in accordance
            with our{' '}
            <a href="/privacy" className="legal__link">
              Privacy Policy
            </a>
            . We do not sell or share your phone number with third parties for their marketing
            purposes.
          </p>
        </section>

        <section className="legal__section">
          <h2>Contact Information</h2>
          <p>
            If you have questions about these Terms and Conditions or our SMS communication
            practices, please contact us:
          </p>
          <ul>
            <li>
              <strong>Email:</strong>{' '}
              <EmailLink className="legal__link legal__link--standalone" />
            </li>
            <li>
              <strong>Business:</strong> SouthEast EdgeRunners
            </li>
          </ul>
        </section>

        <section className="legal__section">
          <h2>Agreement to Terms</h2>
          <p>
            Ticking the SMS consent box on one of our forms means you have read and agree to these
            Terms and Conditions for text messages. Sending a form without ticking the box does not
            sign you up for texts.
          </p>
        </section>
      </div>
    </article>
  );
}

export default TermsPage;
