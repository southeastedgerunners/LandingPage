import EmailLink from './EmailLink';
import { RESPONSE_PROMISE } from '../lib/contact';
import '../pages/LegalPage.css';

/** Shown when a page fails to render. A plain link home reloads the whole app from scratch. */
function SiteError() {
  return (
    <main className="legal">
      <header className="legal__header">
        <h1>Something went wrong on this page</h1>
        <p className="legal__updated">
          Reload to try again. If it keeps happening, email us at <EmailLink className="inline-link" /> and we’ll reply{' '}
          {RESPONSE_PROMISE}.
        </p>
      </header>
      <div className="legal__actions">
        <a href="/" className="cta-button">Go to the homepage</a>
      </div>
    </main>
  );
}

export default SiteError;
