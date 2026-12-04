import { Link } from 'react-router-dom';
import InquiryDemo from '../demo-lab/InquiryDemo';
import { clearSavedDemo } from '../demo-lab/gateway';
import ErrorBoundary from '../components/ErrorBoundary';
import { useCallRequest } from '../components/CallRequestContext';
import { contactRegion } from '../components/PhoneCallBar';
import { usePageTitle } from '../lib/usePageTitle';
import '../demo-lab/DemoLab.css';
// The closing panel shares the homepage's styles.
import './HomePage.css';

function DemoLabPage() {
  usePageTitle(
    'Demo Lab',
    'Try a working piece of the software SouthEast EdgeRunners builds: send a request from a sample business website and watch it land in the owner’s lead desk.',
  );
  const openCallRequest = useCallRequest();

  return (
    <div className="demo-lab">
      <header className="demo-lab__intro">
        <h1>Try the software before you talk to us.</h1>
        <p className="demo-lab__lead">
          Send a request from a sample business’s website, then switch sides and handle it the way the owner would.
        </p>
        <p className="demo-lab__notice">
          <strong>Practice only.</strong> The business, its customers and anything you type are made up. Nothing is
          sent anywhere, and it all stays in this browser tab.
        </p>
      </header>

      {/* A contact region, so the real call bar stays out of the way of the practice form. */}
      <section className="demo-lab__demo" aria-labelledby="inquiry-title" {...contactRegion}>
        <div className="demo-lab__heading">
          <h2 id="inquiry-title">A website request, straight into the owner’s lead list</h2>
          <p>
            Most requests arrive by email or voicemail and get copied somewhere by hand, or forgotten. Here the
            website’s form feeds the lead desk directly.
          </p>
        </div>
        <ErrorBoundary
          fallback={(retry) => (
            <div className="lab__failed" role="alert">
              <p>The demo stopped working in this tab. Start over to load the sample leads again. Nothing you typed was sent anywhere.</p>
              <button
                type="button"
                className="cta-button"
                onClick={() => {
                  clearSavedDemo();
                  retry();
                }}
              >
                Start over
              </button>
            </div>
          )}
        >
          <InquiryDemo />
        </ErrorBoundary>
      </section>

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
            <dt>This copy</dt>
            <dd>
              Simulated. It runs only in your browser, with a made-up detailing shop and made-up leads. In a real
              build, requests go to the business’s own lead desk and the owner gets an alert.
            </dd>
          </div>
          <div>
            <dt>The business</dt>
            <dd>
              Blackbriar Detail Co. is a sample. You can{' '}
              <a className="inline-link" href="/samples/detail-1/">see its full website</a>, or{' '}
              <Link className="inline-link" to="/#sample-sites">browse the other sample sites</Link>.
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
