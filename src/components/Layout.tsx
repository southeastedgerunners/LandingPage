import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import TawkWidget from './TawkWidget';
import RouteChange from './RouteChange';
import PhoneCallBar from './PhoneCallBar';
import { CallRequestProvider, useCallRequest } from './CallRequestContext';
import { SERVICE_AREA } from '../lib/contact';
import { homeSections } from '../content/homePage';
import EmailLink from './EmailLink';
import logoMark from '../assets/logo-mark.webp';
import './Layout.css';

function HeaderCallButton() {
  const openCallRequest = useCallRequest();
  return (
    <button type="button" className="cta-button cta-button--compact site-header__call" onClick={openCallRequest}>
      Request a Call
    </button>
  );
}

function SectionLinks({ className }: { className: string }) {
  return Object.values(homeSections).map(section => (
    <Link key={section.id} to={{ pathname: '/', hash: section.id }} className={className}>
      {section.label}
    </Link>
  ));
}

/** Below 901px the main links sit behind a Menu button; wider, they show in the header. */
function useSiteMenu() {
  const [open, setOpen] = useState(false);
  const { key } = useLocation();
  useEffect(() => setOpen(false), [key]);
  useEffect(() => {
    if (!open) return;
    function closeOnEscape(e: KeyboardEvent) {
      // An open dialog owns Escape.
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      setOpen(false);
      document.getElementById('site-menu-button')?.focus();
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open]);
  return { open, setOpen };
}

function Layout() {
  const menu = useSiteMenu();
  return (
    <CallRequestProvider>
      <div className="app-shell">
        <a className="skip-link" href="#main">Skip to content</a>

        <header className="site-header">
          <Link to="/" className="brand">
            <img src={logoMark} alt="" className="brand__mark" width="40" height="40" />
            <span className="brand__name">
              SouthEast <span className="brand__line">EdgeRunners</span>
            </span>
          </Link>
          {/* Before the nav, so Tab goes from the button into the links it opened. Hidden from 901px. */}
          <button
            id="site-menu-button"
            type="button"
            className="site-menu-button"
            aria-expanded={menu.open}
            aria-controls="site-nav"
            onClick={() => menu.setOpen(!menu.open)}
          >
            {menu.open ? 'Close' : 'Menu'}
          </button>
          {/* Closing on the click, not after navigation, so the section scroll measures the page without the open menu. */}
          <nav
            id="site-nav"
            className="site-nav"
            aria-label="Main"
            data-open={menu.open}
            onClick={() => menu.setOpen(false)}
          >
            <SectionLinks className="site-nav__link" />
            <Link to="/demo-lab" className="site-nav__link">Demo Lab</Link>
          </nav>
          <HeaderCallButton />
        </header>

        <RouteChange mainId="main" />
        <main id="main" className="main-area" tabIndex={-1}>
          <Outlet />
        </main>

        <footer className="footer">
          <div className="footer__contact">
            <p className="footer__brand">SouthEast EdgeRunners</p>
            <p>{SERVICE_AREA}</p>
            <p>
              <EmailLink className="footer__link" />
            </p>
          </div>
          <div className="footer__navs">
            <nav className="footer__nav" aria-label="Site">
              <SectionLinks className="footer__link" />
              <Link to="/demo-lab" className="footer__link">Demo Lab</Link>
            </nav>
            <nav className="footer__nav" aria-label="Legal">
              <Link to="/privacy" className="footer__link">Privacy Policy</Link>
              <Link to="/terms" className="footer__link">Terms and Conditions</Link>
            </nav>
          </div>
          <p className="footer__copyright">© {new Date().getFullYear()} SouthEast EdgeRunners. All rights reserved.</p>
        </footer>

        <PhoneCallBar />
        <TawkWidget />
      </div>
    </CallRequestProvider>
  );
}

export default Layout;
