import { useEffect, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { useCallRequest } from '../components/CallRequestContext';
import { contactRegion } from '../components/PhoneCallBar';
import { usePageTitle } from '../lib/usePageTitle';
import { DEMOS, builtOnLabel, findBundle, type BundleState, type Demo } from '../showroom/demos';
import './ShowroomPage.css';
// The closing panel shares the homepage's styles.
import './HomePage.css';

export const DEMO_LABEL = 'Fictional demo data. Nothing you type leaves your browser.';

// Below this width a framed app is too cramped to use, so each demo opens on its own instead.
const FRAME_WIDTH = '(min-width: 901px)';

function subscribe(onChange: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {};
  const list = window.matchMedia(FRAME_WIDTH);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
}

function useRoomForFrames() {
  return useSyncExternalStore(subscribe, () => typeof window.matchMedia === 'function' && window.matchMedia(FRAME_WIDTH).matches);
}

function useBundle(demo: Demo) {
  const [state, setState] = useState<BundleState>('checking');
  useEffect(() => {
    let current = true;
    findBundle(demo).then((found) => {
      if (current) setState(found);
    });
    return () => {
      current = false;
    };
  }, [demo]);
  return state;
}

function DemoSection({ demo, framed }: { demo: Demo; framed: boolean }) {
  const bundle = useBundle(demo);
  const titleId = `${demo.id}-title`;
  const stamp = [
    `Version ${demo.commit.slice(0, 7)}`,
    demo.contractVersion && `contract ${demo.contractVersion}`,
    `built ${builtOnLabel(demo.builtOn)}`,
  ].filter(Boolean);

  return (
    <section className="showroom__demo" id={demo.id} tabIndex={-1} aria-labelledby={titleId}>
      <div className="showroom__about">
        <h2 id={titleId}>{demo.product}</h2>
        <p className="showroom__caption">{demo.caption}</p>
        <p className="showroom__label">{DEMO_LABEL}</p>
        <p className="showroom__stamp">{stamp.join(' · ')}</p>
      </div>
      {bundle === 'ready' && (
        <div className="showroom__stage">
          {framed && <iframe className="showroom__frame" src={demo.path} title={`${demo.product} demo`} loading="lazy" />}
          <a className={framed ? 'inline-link showroom__open' : 'cta-button'} href={demo.path} target="_blank" rel="noopener">
            {framed ? 'Open full screen' : 'Open the demo'}
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </div>
      )}
      {bundle === 'missing' && (
        <div className="showroom__missing">
          <p>This demo isn’t available on this copy of the site right now.</p>
          <p>
            We’re glad to show it to you on a short call. <Link className="inline-link" to="/contact">Tell us about your business</Link>.
          </p>
        </div>
      )}
    </section>
  );
}

function ShowroomPage() {
  usePageTitle(
    'Showroom',
    'Try the EdgeDesk apps SouthEast EdgeRunners builds, running in your browser with made-up businesses. Nothing you type leaves your browser.',
  );
  const framed = useRoomForFrames();
  const openCallRequest = useCallRequest();

  return (
    <div className="showroom">
      <header className="showroom__intro">
        <h1>The real apps, with made-up businesses</h1>
        <p className="showroom__lead">
          These are the EdgeDesk apps we build on, each running in your browser with a fictional business. Try them the way
          an owner or a customer would.
        </p>
      </header>

      {DEMOS.map((demo) => (
        <DemoSection key={demo.id} demo={demo} framed={framed} />
      ))}

      <section className="closing" aria-labelledby="showroom-closing-title" {...contactRegion}>
        <h2 id="showroom-closing-title">Want this for your business?</h2>
        <p>Tell us how you work today. One short call is enough to see what fits.</p>
        <div className="closing__actions">
          <button type="button" className="cta-button" onClick={openCallRequest}>
            Request a Call
          </button>
          <p className="closing__alt">
            Or{' '}
            <Link className="inline-link" to="/contact">
              fill out the intake form
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}

export default ShowroomPage;
