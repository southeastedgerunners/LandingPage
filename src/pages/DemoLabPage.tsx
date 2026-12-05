import { Link } from 'react-router-dom';
import { useCallRequest } from '../components/CallRequestContext';
import { contactRegion } from '../components/PhoneCallBar';
import { usePageTitle } from '../lib/usePageTitle';
import './DemoLabPage.css';
// The closing panel shares the homepage's styles.
import './HomePage.css';

function DemoLabPage() {
  usePageTitle(
    'Demo Lab',
    'Try a working piece of the software SouthEast EdgeRunners builds: send a request as a customer and handle it as the owner, in the real EdgeDesk.Leads with a made-up business.',
  );
  const openCallRequest = useCallRequest();

  return (
    <div className="demo-lab">
      <header className="demo-lab__intro">
        <h1>Try the software before you talk to us.</h1>
        <p className="demo-lab__lead">
          Send a request as a customer, then switch sides and handle it the way the owner would. It’s the real lead desk
          we build on, EdgeDesk.Leads, running with a made-up business.
        </p>
        <p className="demo-lab__notice">
          <strong>Practice only.</strong> Fictional demo data. Nothing you type leaves your browser.
        </p>
        <p className="demo-lab__actions">
          <Link className="cta-button" to="/showroom#leads">
            Open the Leads demo
          </Link>
        </p>
      </header>

      <section className="demo-lab__real" aria-labelledby="real-title">
        <h2 id="real-title">What’s real here</h2>
        <dl className="demo-lab__facts">
          <div>
            <dt>The idea</dt>
            <dd>
              This is how we connect a website to a lead desk. Every request lands in one list with its details,
              status and history, so nothing slips.
            </dd>
          </div>
          <div>
            <dt>The software</dt>
            <dd>
              The demo is the real app at a dated version, running only in your browser with a made-up business. In a
              real setup, requests go to the business’s own lead desk and the owner gets an alert.
            </dd>
          </div>
          <div>
            <dt>More to try</dt>
            <dd>
              The <Link className="inline-link" to="/showroom">showroom</Link> also has online booking and a
              barbershop’s own app. You can also <a className="inline-link" href="/samples/">browse the sample sites</a>.
            </dd>
          </div>
        </dl>
      </section>

      <section className="closing" aria-labelledby="lab-closing-title" {...contactRegion}>
        <h2 id="lab-closing-title">Want this behind your own website?</h2>
        <p>Your real requests go to a person, not a demo. One short call is enough to see what fits.</p>
        <div className="closing__actions">
          <button type="button" className="cta-button" onClick={openCallRequest}>
            Request a Call
          </button>
        </div>
      </section>
    </div>
  );
}

export default DemoLabPage;
