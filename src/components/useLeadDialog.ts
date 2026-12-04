import { useRef, useState } from 'react';

/**
 * Open state for a dialog holding a lead form. Closing before a send keeps the half-filled
 * form. Once a lead is sent, closing by any route (Done, Escape, ×, backdrop) remounts the
 * form, so the next opening starts fresh instead of on the old "Thanks" screen.
 */
export function useLeadDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const sent = useRef(false);
  return {
    isOpen,
    formKey,
    open: () => setIsOpen(true),
    close: () => {
      setIsOpen(false);
      if (!sent.current) return;
      sent.current = false;
      setFormKey((key) => key + 1);
    },
    markSent: () => {
      sent.current = true;
    },
  };
}
