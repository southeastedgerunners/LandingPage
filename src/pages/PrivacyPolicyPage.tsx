import './LegalPage.css';
import { usePageTitle } from '../lib/usePageTitle';
import EmailLink from '../components/EmailLink';

function PrivacyPolicyPage() {
  usePageTitle('Privacy Policy', 'How SouthEast EdgeRunners collects, uses and protects your information, including SMS messages.');
  return (
    <article className="legal">
      <header className="legal__header">
        <h1>Privacy Policy</h1>
        <p className="legal__updated">Last updated: December 2026</p>
      </header>

      {/* TODO(legal): this page is a draft from 2026-12-04 for owner and counsel review before release
          (docs/release-checklist.md). PrivacyPolicyPage.test.tsx checks it against the forms. */}
      <div className="legal__body">
        <section className="legal__section">
          <h2>Information We Collect</h2>
          <p>
            We collect only what you type into our forms or send us by email. Two forms on this
            website collect personal information:
          </p>
          <ul>
            <li>
              <strong>Request a Call form:</strong> your name, your phone number, and whether you
              ticked the "Text messages (optional)" box.
            </li>
            <li>
              <strong>Free Business Intake form:</strong> your name, your business name, your phone
              number, your email address, your website and industry if you give them, your message,
              and whether you ticked the "Text messages (optional)" box.
            </li>
          </ul>
          <p>
            Each submission also records which form you used. If you email us, we receive your email
            address and what you write.
          </p>
          <p>
            The showroom demos and the sample business websites have practice forms. What you type
            there is not sent to us or anyone else. The showroom demos keep it in this browser's
            storage on your device, so it can still be there when you come back. Clearing this
            site's data in your browser removes it.
          </p>
        </section>

        <section className="legal__section">
          <h2>How We Use Your Information</h2>
          <p>We use the information we collect to:</p>
          <ul>
            <li>Respond to inquiries and provide our services</li>
            <li>Send relevant updates about your project or account</li>
            <li>Improve our offerings and customer experience</li>
            <li>Comply with legal obligations</li>
          </ul>
        </section>

        <section className="legal__section">
          <h2>Who Handles Your Information</h2>
          <p>
            We do not sell, trade, or rent your personal information to third parties. These
            services handle it on our behalf:
          </p>
          <ul>
            <li>
              <strong>Netlify</strong> hosts this website. It receives and stores what you send
              through our forms, checks each submission for spam, and emails it to our business
              inbox. Like any web host, it also handles the technical details your browser sends
              to load a page, such as your IP address.
            </li>
            <li>
              <strong>Our email provider</strong> holds those emails and any email you send us.
            </li>
          </ul>
        </section>

        <section className="legal__section">
          <h2>How Long We Keep It</h2>
          <p>
            Form submissions stay in our Netlify account, and their emails stay in our inbox, until
            we delete them. We keep your details while we are talking with you or working together.
            To have us delete what you sent, email <EmailLink className="legal__link" />.
          </p>
        </section>

        <section className="legal__section">
          <h2>Cookies and Tracking</h2>
          <p>
            This website does not set cookies and does not use analytics, advertising or tracking
            tools.
          </p>
        </section>

        <section className="legal__section">
          <h2>Data Security</h2>
          <p>
            We implement reasonable security measures to protect your personal information. However,
            no method of transmission over the internet is 100% secure.
          </p>
        </section>

        <section className="legal__section">
          <h2>SMS / Text Message Communications</h2>
          <p>
            We send text messages only to people who tick the "Text messages (optional)" box on one
            of our forms. If you tick it, you agree to receive text messages from SouthEast
            EdgeRunners at the phone number you provided, about your inquiry, including updates,
            reminders, and follow-ups.
          </p>
          <ul>
            <li>
              <strong>Opt-in:</strong> SMS consent is given only by ticking the box on the Request a
              Call form or the Free Business Intake form. The box starts unticked, and either form
              can be sent without it. Each submission records your choice as yes or no.
            </li>
            <li><strong>Opt-out:</strong> Reply <strong>STOP</strong> at any time to unsubscribe from SMS messages. You will receive a one-time confirmation and no further messages will be sent.</li>
            <li><strong>Help:</strong> Reply <strong>HELP</strong> for assistance or contact us at <EmailLink className="legal__link" />.</li>
            <li><strong>Frequency:</strong> Message frequency varies based on your inquiry.</li>
            <li><strong>Rates:</strong> Message and data rates may apply depending on your carrier and plan.</li>
            <li><strong>Sharing:</strong> Your phone number and SMS consent are never sold or shared with third parties for their own marketing purposes.</li>
          </ul>
        </section>

        <section className="legal__section">
          <h2>Contact Us</h2>
          <p>
            If you have any questions about this Privacy Policy, or want to see, correct or delete
            what you sent us, please contact us at{' '}
            <EmailLink className="legal__link" />
            .
          </p>
        </section>
      </div>
    </article>
  );
}

export default PrivacyPolicyPage;
