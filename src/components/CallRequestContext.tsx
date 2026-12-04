import { createContext, useContext, type ReactNode } from 'react';
import Modal from './Modal';
import CallRequestForm from './CallRequestForm';
import { useLeadDialog } from './useLeadDialog';

const CallRequestContext = createContext<() => void>(() => {});

/** Opens the "Request a Call" dialog. Available anywhere inside CallRequestProvider. */
export function useCallRequest() {
  return useContext(CallRequestContext);
}

/** Owns the single site-wide "Request a Call" dialog so the header and page CTAs share it. */
export function CallRequestProvider({ children }: { children: ReactNode }) {
  const dialog = useLeadDialog();

  return (
    <CallRequestContext.Provider value={dialog.open}>
      {children}
      <Modal isOpen={dialog.isOpen} onClose={dialog.close} labelledBy="call-title" size="slim">
        <CallRequestForm key={dialog.formKey} headingId="call-title" onSent={dialog.markSent} onDone={dialog.close} />
      </Modal>
    </CallRequestContext.Provider>
  );
}
