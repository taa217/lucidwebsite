import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageSquareHeart,
  X,
} from 'lucide-react';
import { useWaitlist } from '../context/WaitlistContext';
import {
  getFounderBookingUrl,
  getStoredWaitlistRecord,
  isValidEmail,
  ROLE_OPTIONS,
  SUBJECT_QUICK_PICKS,
  submitWaitlistEmail,
  updateWaitlistDiscovery,
  WORKAROUND_OPTIONS,
} from '../services/waitlistService';
import { identifyWaitlistUser, trackEvent } from '../services/analytics';

const SHARE_URL = 'https://mylucid.space/?ref=early';

export const WaitlistModal: React.FC = () => {
  const {
    isModalOpen,
    modalStep,
    ctaSource,
    preselectedSubject,
    alreadyRegisteredNotice,
    demoInteracted,
    demoSubjectTried,
    record,
    closeWaitlistModal,
    setModalStep,
    syncRecord,
  } = useWaitlist();

  // Step 1 local state
  const [emailInput, setEmailInput] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [emailSubmitting, setEmailSubmitting] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);

  // Step 2 local state (Customer Discovery — Steve Blank Earlyvangelist filter)
  const [role, setRole] = useState('');
  const [selectedSubjectChip, setSelectedSubjectChip] = useState('');
  const [customSubject, setCustomSubject] = useState('');
  const [workarounds, setWorkarounds] = useState<string[]>([]);
  const [openToChat, setOpenToChat] = useState(false);
  const [discoverySubmitting, setDiscoverySubmitting] = useState(false);
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);

  // Step 3 share state
  const [copiedLink, setCopiedLink] = useState(false);
  const [skippedDiscovery, setSkippedDiscovery] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const founderBookingUrl = getFounderBookingUrl();

  // Sync saved values & context pre-selections when modal opens
  useEffect(() => {
    if (!isModalOpen) return;

    setEmailError(null);
    setDiscoveryError(null);
    setCopiedLink(false);
    setSkippedDiscovery(false);
    setIsDuplicate(alreadyRegisteredNotice || Boolean(record?.alreadyRegistered));

    const existingDiscovery = record?.discovery;
    if (existingDiscovery) {
      setRole(existingDiscovery.role || '');
      const matchingPick = SUBJECT_QUICK_PICKS.find(
        (pick) => pick === existingDiscovery.hardestSubject,
      );
      if (matchingPick) {
        setSelectedSubjectChip(matchingPick);
        setCustomSubject('');
      } else {
        setSelectedSubjectChip('');
        setCustomSubject(existingDiscovery.hardestSubject || '');
      }
      setWorkarounds(existingDiscovery.currentWorkarounds || []);
      setOpenToChat(Boolean(existingDiscovery.openToChat));
    } else {
      setRole('');
      setWorkarounds([]);
      setOpenToChat(false);
      if (preselectedSubject) {
        const matchingPick = SUBJECT_QUICK_PICKS.find((pick) => pick === preselectedSubject);
        setSelectedSubjectChip(matchingPick || '');
        setCustomSubject(matchingPick ? '' : preselectedSubject);
      } else {
        setSelectedSubjectChip('');
        setCustomSubject('');
      }
    }

    if (modalStep === 'email') {
      const timer = window.setTimeout(() => emailRef.current?.focus(), 90);
      return () => window.clearTimeout(timer);
    }
  }, [isModalOpen, modalStep, preselectedSubject, alreadyRegisteredNotice, record]);

  // Lock page scroll & handle Escape key
  useEffect(() => {
    if (!isModalOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeWaitlistModal();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isModalOpen, closeWaitlistModal]);

  const effectiveSubject = customSubject.trim() || selectedSubjectChip;

  const handleToggleWorkaround = (label: string) => {
    setWorkarounds((prev) => {
      if (prev.includes(label)) {
        return prev.filter((item) => item !== label);
      }
      // Keep selection crisp (max 2 workarounds)
      if (prev.length >= 2) {
        return [prev[1], label];
      }
      return [...prev, label];
    });
  };

  const handleEmailStepSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setEmailError(null);

    if (!isValidEmail(emailInput)) {
      setEmailError('Please enter a valid email address.');
      return;
    }

    setEmailSubmitting(true);
    const result = await submitWaitlistEmail({
      email: emailInput,
      ctaSource,
      demoInteracted,
      demoSubjectTried,
      honeypot,
    });
    setEmailSubmitting(false);

    if (!result.ok) {
      setEmailError(result.error || 'Couldn’t save your spot right now. Please try again.');
      return;
    }

    const updated = getStoredWaitlistRecord() || {
      email: result.email,
      joinedAt: new Date().toISOString(),
      alreadyRegistered: result.status === 'already_registered',
      completedDiscovery: false,
    };

    identifyWaitlistUser(updated.email, {
      waitlist_source: ctaSource,
      demo_interacted: demoInteracted,
    });
    trackEvent('waitlist_email_submitted', {
      cta_source: ctaSource,
      status: result.status,
      demo_interacted: demoInteracted,
      demo_subject_tried: demoSubjectTried,
    });

    syncRecord(updated);
    setIsDuplicate(result.status === 'already_registered');
    setEmailInput('');
    setModalStep('discovery');
  };

  const handleDiscoverySubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!record?.email) {
      setModalStep('email');
      return;
    }

    setDiscoveryError(null);
    setDiscoverySubmitting(true);

    const discovery = {
      role,
      hardestSubject: effectiveSubject,
      currentWorkarounds: workarounds,
      openToChat,
    };

    const result = await updateWaitlistDiscovery({
      email: record.email,
      discovery,
      ctaSource,
      demoInteracted,
      demoSubjectTried,
    });

    setDiscoverySubmitting(false);

    if (!result.ok) {
      setDiscoveryError(
        result.error || 'Couldn’t save your preferences — your email is already safely saved.',
      );
      return;
    }

    const updated = getStoredWaitlistRecord() || {
      ...record,
      completedDiscovery: true,
      discovery,
    };

    identifyWaitlistUser(record.email, {
      role,
      hardest_subject: effectiveSubject,
      open_to_chat: openToChat,
    });
    trackEvent('waitlist_discovery_completed', {
      cta_source: ctaSource,
      role,
      hardest_subject: effectiveSubject,
      current_workarounds: workarounds,
      open_to_chat: openToChat,
    });

    syncRecord(updated);
    setSkippedDiscovery(false);
    setModalStep('confirmed');
  };

  const handleSkipDiscovery = () => {
    trackEvent('waitlist_discovery_skipped', { cta_source: ctaSource });
    setSkippedDiscovery(true);
    setModalStep('confirmed');
  };

  const handleCopyShareLink = async () => {
    trackEvent('waitlist_share_link_copied', { cta_source: ctaSource });
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(SHARE_URL);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    }
  };

  const handleJumpToDemo = () => {
    closeWaitlistModal();
    const demoEl = document.getElementById('demo');
    if (demoEl) {
      demoEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <AnimatePresence>
      {isModalOpen && (
        <motion.div
          className="wl-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={closeWaitlistModal}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="wl-modal-title"
            className="wl-modal"
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Bar */}
            <div className="wl-modal__top">
              <div className="wl-modal__steps" aria-label="Early access progress">
                <span className={`wl-step-dot ${modalStep === 'email' ? 'active' : 'done'}`} />
                <span
                  className={`wl-step-dot ${
                    modalStep === 'discovery'
                      ? 'active'
                      : modalStep === 'confirmed'
                      ? 'done'
                      : ''
                  }`}
                />
                <span className="wl-step-label">
                  {modalStep === 'email' &&
                    (preselectedSubject
                      ? `FOUNDING COHORT · ${preselectedSubject.toUpperCase()}`
                      : 'STEP 1 OF 2 · EARLY ACCESS')}
                  {modalStep === 'discovery' && 'STEP 2 OF 2 · STUDY FOCUS'}
                  {modalStep === 'confirmed' && 'FOUNDING COHORT · CONFIRMED'}
                </span>
              </div>

              <button
                type="button"
                className="wl-modal__close"
                onClick={closeWaitlistModal}
                aria-label="Close early access dialog"
              >
                <X size={18} />
              </button>
            </div>

            <AnimatePresence mode="wait">
              {/* =============================================================
                  STEP 1: ZERO-FRICTION EMAIL CAPTURE
                  ============================================================= */}
              {modalStep === 'email' && (
                <motion.div
                  key="step-email"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.18 }}
                  className="wl-modal__body"
                >
                  <h2 id="wl-modal-title" className="wl-modal__title">
                    {preselectedSubject
                      ? `Use Lucid with your own ${preselectedSubject.toLowerCase()} notes.`
                      : 'Claim your free founding access spot.'}
                  </h2>

                  <p className="wl-modal__lead">
                    We invite founding students weekly by subject — plus you’ll unlock our{' '}
                    <strong>5-Minute Visual Memory Cheat Sheet</strong> immediately.
                  </p>

                  <form onSubmit={handleEmailStepSubmit} noValidate className="wl-modal-form">
                    <input
                      type="text"
                      name="company_website"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="wl-honeypot"
                    />

                    <label htmlFor="wl-modal-email" className="wl-field-label">
                      Email address
                    </label>
                    <input
                      ref={emailRef}
                      id="wl-modal-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="you@university.edu"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        if (emailError) setEmailError(null);
                      }}
                      disabled={emailSubmitting}
                      aria-invalid={Boolean(emailError)}
                      className={`wl-text-input ${emailError ? 'has-error' : ''}`}
                    />

                    {emailError && (
                      <p className="wl-field-error" role="alert">
                        {emailError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={emailSubmitting}
                      className="wl-btn-primary full"
                      id="wl-modal-submit-email"
                    >
                      {emailSubmitting ? (
                        <>
                          <Loader2 size={16} className="wl-spin" aria-hidden="true" />
                          <span>Saving your spot…</span>
                        </>
                      ) : (
                        <>
                          <span>Get Free Early Access</span>
                          <ArrowRight size={16} aria-hidden="true" />
                        </>
                      )}
                    </button>

                    <p className="wl-modal__footnote">
                      Free during founding access · Instant PDF cheat sheet · Zero spam.
                    </p>
                  </form>
                </motion.div>
              )}

              {/* =============================================================
                  STEP 2: 20-SECOND EARLYVANGELIST DISCOVERY (OPTIONAL)
                  ============================================================= */}
              {modalStep === 'discovery' && (
                <motion.div
                  key="step-discovery"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.18 }}
                  className="wl-modal__body"
                >
                  <div className="wl-saved-banner" role="status" aria-live="polite">
                    <CheckCircle2 size={18} className="wl-saved-banner__icon" aria-hidden="true" />
                    <div>
                      <h2 id="wl-modal-title" className="wl-saved-banner__title">
                        {isDuplicate
                          ? 'Good news — you’re already on the early access list.'
                          : 'You’re on the early access list.'}
                      </h2>
                      <span>
                        {isDuplicate
                          ? 'Want to update your study focus below so we match you to the right batch?'
                          : 'Three quick taps (20s) help us unlock your subject batch first.'}
                      </span>
                    </div>
                  </div>

                  <form onSubmit={handleDiscoverySubmit} className="wl-discovery-form">
                    {/* Q1: Customer Segment Hypothesis */}
                    <fieldset className="wl-fieldset">
                      <legend className="wl-field-label">
                        1. What best describes you right now?
                      </legend>
                      <div className="wl-chip-group">
                        {ROLE_OPTIONS.map((option) => {
                          const active = role === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              aria-pressed={active}
                              className={`wl-chip ${active ? 'active' : ''}`}
                              onClick={() => setRole(active ? '' : option)}
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    {/* Q2: Burning Pain & Urgency */}
                    <fieldset className="wl-fieldset">
                      <legend className="wl-field-label">
                        2. Hardest subject or upcoming exam on your plate?
                      </legend>
                      <div className="wl-chip-group">
                        {SUBJECT_QUICK_PICKS.map((pick) => {
                          const active = selectedSubjectChip === pick;
                          return (
                            <button
                              key={pick}
                              type="button"
                              aria-pressed={active}
                              className={`wl-chip ${active ? 'active' : ''}`}
                              onClick={() => {
                                setSelectedSubjectChip(active ? '' : pick);
                                if (!active) setCustomSubject('');
                              }}
                            >
                              {pick}
                            </button>
                          );
                        })}
                      </div>
                      <label htmlFor="wl-custom-subject" className="wl-sr-only">
                        Or type a specific class or exam
                      </label>
                      <input
                        id="wl-custom-subject"
                        type="text"
                        placeholder="Or type a class or exam (e.g. Organic Chem)"
                        value={customSubject}
                        onChange={(e) => {
                          setCustomSubject(e.target.value);
                          if (e.target.value.trim()) setSelectedSubjectChip('');
                        }}
                        className="wl-text-input compact"
                      />
                    </fieldset>

                    {/* Q3: Current Workaround (Blank Earlyvangelist Level 4-5 Detector) */}
                    <fieldset className="wl-fieldset">
                      <legend className="wl-field-label">
                        3. When a hard topic won’t click today, what do you try first?{' '}
                        <span className="wl-field-hint">(Pick up to 2)</span>
                      </legend>
                      <div className="wl-workaround-list">
                        {WORKAROUND_OPTIONS.map((item) => {
                          const active = workarounds.includes(item.label);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              aria-pressed={active}
                              className={`wl-workaround-btn ${active ? 'active' : ''}`}
                              onClick={() => handleToggleWorkaround(item.label)}
                            >
                              <span className="wl-workaround-check" aria-hidden="true">
                                {active && <Check size={12} />}
                              </span>
                              <span className="wl-workaround-copy">
                                <strong>{item.label}</strong>
                                <span>{item.hint}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    {/* Q4: The Golden Door to Phase 2 Customer Discovery */}
                    <label className={`wl-founder-optin ${openToChat ? 'checked' : ''}`}>
                      <input
                        type="checkbox"
                        checked={openToChat}
                        onChange={(e) => setOpenToChat(e.target.checked)}
                        className="wl-founder-optin__checkbox"
                      />
                      <span className="wl-founder-optin__content">
                        <span className="wl-founder-optin__head">
                          <span className="wl-founder-optin__title">
                            I’m open to a quick 15-min chat with the founder
                          </span>
                          <span className="wl-priority-badge">Priority spot</span>
                        </span>
                        <span className="wl-founder-optin__quote">
                          No sales pitch — I’d love to hear how you study today, and I’ll bump you
                          into our very first free cohort.
                        </span>
                      </span>
                    </label>

                    {discoveryError && (
                      <p className="wl-field-error" role="alert">
                        {discoveryError}
                      </p>
                    )}

                    <div className="wl-discovery-actions">
                      <button
                        type="submit"
                        disabled={discoverySubmitting}
                        className="wl-btn-primary"
                        id="wl-save-discovery-btn"
                      >
                        {discoverySubmitting ? (
                          <>
                            <Loader2 size={15} className="wl-spin" aria-hidden="true" />
                            <span>Saving…</span>
                          </>
                        ) : (
                          <>
                            <span>Save &amp; prioritize my spot</span>
                            <ArrowRight size={15} aria-hidden="true" />
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        className="wl-btn-ghost"
                        onClick={handleSkipDiscovery}
                      >
                        Skip for now
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}

              {/* =============================================================
                  STEP 3: FOUNDING CONFIRMATION + BOOKING + RECIPROCITY LOOP
                  ============================================================= */}
              {modalStep === 'confirmed' && (
                <motion.div
                  key="step-confirmed"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.18 }}
                  className="wl-modal__body wl-confirmed"
                >
                  <div className="wl-confirmed__badge" aria-hidden="true">
                    <CheckCircle2 size={28} />
                  </div>

                  <h2 id="wl-modal-title" className="wl-modal__title">
                    {skippedDiscovery || !record?.completedDiscovery
                      ? 'You’re on the early access list.'
                      : 'Spot saved — and prioritized.'}
                  </h2>

                  <p className="wl-modal__lead">
                    {record?.discovery?.hardestSubject ? (
                      <>
                        We noted your focus on{' '}
                        <strong>{record.discovery.hardestSubject}</strong> for{' '}
                        <strong>{record.email}</strong>. Watch your inbox for a quick personal note
                        from Clyde.
                      </>
                    ) : (
                      <>
                        We saved <strong>{record?.email}</strong> for our upcoming weekly cohorts.
                        Watch your inbox for a quick personal note from Clyde.
                      </>
                    )}
                  </p>

                  {/* Instant Lead Generator Bonus: 5-Minute Visual Memory Cheat Sheet */}
                  <div className="wl-guide-card">
                    <div className="wl-guide-card__copy">
                      <BookOpen size={18} className="wl-guide-card__icon" aria-hidden="true" />
                      <div>
                        <strong>Your free guide is unlocked</strong>
                        <span>5-Minute Visual Memory Cheat Sheet (read or save as PDF)</span>
                      </div>
                    </div>
                    <a
                      href={`${process.env.PUBLIC_URL || ''}/lucid-visual-memory-guide.html`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="wl-guide-card__btn"
                      id="wl-open-memory-guide"
                      onClick={() =>
                        trackEvent('memory_guide_opened', {
                          source: 'waitlist_confirmation',
                          cta_source: ctaSource,
                        })
                      }
                    >
                      <span>Open Guide</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </a>
                  </div>

                  {/* Conditional 15-min Founder Chat Card */}
                  {record?.discovery?.openToChat && (
                    <div className="wl-founder-card">
                      <div className="wl-founder-card__head">
                        <MessageSquareHeart size={18} aria-hidden="true" />
                        <strong>Thanks for being open to a quick founder chat!</strong>
                      </div>
                      {founderBookingUrl ? (
                        <>
                          <p>
                            Grab any 15-minute slot that fits your schedule and we’ll bump you to
                            the very first founding cohort.
                          </p>
                          <a
                            href={founderBookingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="wl-btn-primary"
                            onClick={() =>
                              trackEvent('founder_chat_booking_clicked', { cta_source: ctaSource })
                            }
                          >
                            <Calendar size={15} aria-hidden="true" />
                            <span>Pick a 15-min time</span>
                          </a>
                        </>
                      ) : (
                        <p>
                          I’ll personally email you within 24 hours with a couple of easy times —
                          or feel free to hit reply on the welcome note in your inbox right now.
                        </p>
                      )}
                    </div>
                  )}

                  {/* If they haven't tried the 60-second interactive memory lesson yet */}
                  {!demoInteracted && (
                    <button
                      type="button"
                      className="wl-demo-nudge"
                      onClick={handleJumpToDemo}
                    >
                      <span>Try the 60-second visual memory lesson while you wait</span>
                      <ArrowDown size={15} aria-hidden="true" />
                    </button>
                  )}

                  {/* StoryBrand Referral Loop */}
                  <div className="wl-share-box">
                    <div className="wl-share-box__copy">
                      <strong>Studying with a friend?</strong>
                      <span>Share Lucid so you both get into early access faster.</span>
                    </div>
                    <button
                      type="button"
                      className={`wl-copy-btn ${copiedLink ? 'copied' : ''}`}
                      onClick={handleCopyShareLink}
                    >
                      {copiedLink ? (
                        <>
                          <Check size={14} aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={14} aria-hidden="true" />
                          <span>Copy link</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="wl-confirmed__footer">
                    <button
                      type="button"
                      className="wl-btn-ghost"
                      onClick={() => setModalStep('discovery')}
                    >
                      {record?.completedDiscovery ? 'Edit my study focus' : 'Prioritize my spot'}
                    </button>
                    <button
                      type="button"
                      className="wl-btn-secondary"
                      onClick={closeWaitlistModal}
                    >
                      Done
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
