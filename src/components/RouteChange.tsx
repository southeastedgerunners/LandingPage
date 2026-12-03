import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * On in-app navigation, start the new page at the top and move focus to <main>,
 * so keyboard and screen-reader users land on the new content, not the old link.
 */
function RouteChange({ mainId }: { mainId: string }) {
  // key changes on every navigation, so a second click on the same section link scrolls again.
  const { key, hash } = useLocation();
  const first = useRef(true);

  useEffect(() => {
    const isFirst = first.current;
    first.current = false;
    const section = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (section) {
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      section.scrollIntoView({ behavior: reduceMotion || isFirst ? 'auto' : 'smooth', block: 'start' });
      section.focus({ preventScroll: true });
      return;
    }
    if (isFirst) return;
    window.scrollTo(0, 0);
    document.getElementById(mainId)?.focus({ preventScroll: true });
  }, [key, hash, mainId]);

  return null;
}

export default RouteChange;
