import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  captureAttribution,
  DEMO_SUBJECT_TO_PICK,
  getStoredWaitlistRecord,
  type WaitlistCtaSource,
  type WaitlistStoredRecord,
} from '../services/waitlistService';
import { trackEvent } from '../services/analytics';

export type WaitlistModalStep = 'email' | 'discovery' | 'confirmed';

export interface OpenWaitlistOptions {
  source?: WaitlistCtaSource;
  demoSubject?: string;
  initialStep?: WaitlistModalStep;
  alreadyRegistered?: boolean;
}

interface WaitlistContextValue {
  isModalOpen: boolean;
  modalStep: WaitlistModalStep;
  ctaSource: WaitlistCtaSource;
  preselectedSubject: string | null;
  alreadyRegisteredNotice: boolean;
  demoInteracted: boolean;
  demoSubjectTried: string | null;
  record: WaitlistStoredRecord | null;
  openWaitlistModal: (options?: OpenWaitlistOptions) => void;
  closeWaitlistModal: () => void;
  setModalStep: (step: WaitlistModalStep) => void;
  markDemoInteracted: (subject?: string) => void;
  syncRecord: (next: WaitlistStoredRecord | null) => void;
}

const noop = () => {};

const defaultContextValue: WaitlistContextValue = {
  isModalOpen: false,
  modalStep: 'email',
  ctaSource: 'modal',
  preselectedSubject: null,
  alreadyRegisteredNotice: false,
  demoInteracted: false,
  demoSubjectTried: null,
  record: null,
  openWaitlistModal: noop,
  closeWaitlistModal: noop,
  setModalStep: noop,
  markDemoInteracted: noop,
  syncRecord: noop,
};

const WaitlistContext = createContext<WaitlistContextValue>(defaultContextValue);

export const WaitlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<WaitlistModalStep>('email');
  const [ctaSource, setCtaSource] = useState<WaitlistCtaSource>('hero');
  const [preselectedSubject, setPreselectedSubject] = useState<string | null>(null);
  const [alreadyRegisteredNotice, setAlreadyRegisteredNotice] = useState(false);
  const [demoInteracted, setDemoInteracted] = useState(false);
  const [demoSubjectTried, setDemoSubjectTried] = useState<string | null>(null);
  const [record, setRecord] = useState<WaitlistStoredRecord | null>(() => getStoredWaitlistRecord());

  useEffect(() => {
    captureAttribution();
  }, []);

  const markDemoInteracted = useCallback((subject?: string) => {
    setDemoInteracted(true);
    if (subject) {
      setDemoSubjectTried(subject);
    }
  }, []);

  const syncRecord = useCallback((next: WaitlistStoredRecord | null) => {
    setRecord(next);
  }, []);

  const openWaitlistModal = useCallback(
    (options?: OpenWaitlistOptions) => {
      const source = options?.source || 'modal';
      setCtaSource(source);

      if (options?.demoSubject) {
        const mapped = DEMO_SUBJECT_TO_PICK[options.demoSubject] || options.demoSubject;
        setPreselectedSubject(mapped);
      } else if (demoSubjectTried) {
        setPreselectedSubject(DEMO_SUBJECT_TO_PICK[demoSubjectTried] || demoSubjectTried);
      } else {
        setPreselectedSubject(null);
      }

      setAlreadyRegisteredNotice(Boolean(options?.alreadyRegistered));

      let resolvedStep: WaitlistModalStep = 'email';
      if (options?.initialStep) {
        resolvedStep = options.initialStep;
      } else if (record?.email) {
        resolvedStep = record.completedDiscovery ? 'confirmed' : 'discovery';
      }
      setModalStep(resolvedStep);

      trackEvent('waitlist_modal_opened', {
        cta_source: source,
        initial_step: resolvedStep,
        demo_interacted: demoInteracted,
      });

      setIsModalOpen(true);
    },
    [demoInteracted, demoSubjectTried, record],
  );

  const closeWaitlistModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const value = useMemo<WaitlistContextValue>(
    () => ({
      isModalOpen,
      modalStep,
      ctaSource,
      preselectedSubject,
      alreadyRegisteredNotice,
      demoInteracted,
      demoSubjectTried,
      record,
      openWaitlistModal,
      closeWaitlistModal,
      setModalStep,
      markDemoInteracted,
      syncRecord,
    }),
    [
      isModalOpen,
      modalStep,
      ctaSource,
      preselectedSubject,
      alreadyRegisteredNotice,
      demoInteracted,
      demoSubjectTried,
      record,
      openWaitlistModal,
      closeWaitlistModal,
      markDemoInteracted,
      syncRecord,
    ],
  );

  return <WaitlistContext.Provider value={value}>{children}</WaitlistContext.Provider>;
};

export function useWaitlist(): WaitlistContextValue {
  return useContext(WaitlistContext);
}
