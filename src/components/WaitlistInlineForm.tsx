import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { useWaitlist } from '../context/WaitlistContext';
import {
  clearStoredWaitlistRecord,
  getStoredWaitlistRecord,
  isValidEmail,
  submitWaitlistEmail,
  type WaitlistCtaSource,
} from '../services/waitlistService';
import { identifyWaitlistUser, resetAnalyticsUser, trackEvent } from '../services/analytics';

interface WaitlistInlineFormProps {
  ctaSource: WaitlistCtaSource;
  variant?: 'hero' | 'dark';
  inputId: string;
  buttonId: string;
  buttonLabel?: string;
}

export const WaitlistInlineForm: React.FC<WaitlistInlineFormProps> = ({
  ctaSource,
  variant = 'hero',
  inputId,
  buttonId,
  buttonLabel = 'Get Free Early Access',
}) => {
  const {
    record,
    demoInteracted,
    demoSubjectTried,
    openWaitlistModal,
    syncRecord,
  } = useWaitlist();

  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [switchingEmail, setSwitchingEmail] = useState(false);

  const showJoinedState = Boolean(record?.email && !switchingEmail);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!isValidEmail(email)) {
      setError('Enter a valid email address so we can send your early access invite.');
      return;
    }

    setSubmitting(true);
    const result = await submitWaitlistEmail({
      email,
      ctaSource,
      demoInteracted,
      demoSubjectTried,
      honeypot,
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error || 'Couldn’t save your spot right now. Please try again.');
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
    setEmail('');
    setSwitchingEmail(false);

    openWaitlistModal({
      source: ctaSource,
      initialStep: 'discovery',
      alreadyRegistered: result.status === 'already_registered',
    });
  };

  if (showJoinedState && record) {
    return (
      <div
        className={`wl-joined-bar wl-joined-bar--${variant}`}
        role="status"
        aria-live="polite"
      >
        <div className="wl-joined-bar__info">
          <CheckCircle2 size={18} className="wl-joined-bar__icon" aria-hidden="true" />
          <div className="wl-joined-bar__text">
            <strong>
              {record.completedDiscovery
                ? 'Your founding spot is prioritized.'
                : 'You’re on the early access list.'}
            </strong>
            <span>{record.email}</span>
          </div>
        </div>

        <div className="wl-joined-bar__actions">
          <button
            type="button"
            className="wl-joined-bar__primary"
            onClick={() =>
              openWaitlistModal({
                source: ctaSource,
                initialStep: record.completedDiscovery ? 'confirmed' : 'discovery',
              })
            }
          >
            {!record.completedDiscovery && <Sparkles size={13} aria-hidden="true" />}
            <span>
              {record.completedDiscovery ? 'View spot' : 'Prioritize spot (20s)'}
            </span>
          </button>

          <button
            type="button"
            className="wl-joined-bar__switch"
            onClick={() => {
              clearStoredWaitlistRecord();
              resetAnalyticsUser();
              syncRecord(null);
              setSwitchingEmail(true);
            }}
          >
            Use another email
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className={`wl-inline wl-inline--${variant}`}
      onSubmit={handleSubmit}
      noValidate
      aria-label="Join Lucid early access waitlist"
    >
      {/* Hidden honeypot against automated bots */}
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

      <div className={`wl-inline__capsule ${error ? 'has-error' : ''}`}>
        <label htmlFor={inputId} className="wl-sr-only">
          Email address
        </label>
        <input
          id={inputId}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="Enter your email address"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          disabled={submitting}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className="wl-inline__input"
        />
        <button
          id={buttonId}
          type="submit"
          disabled={submitting}
          className="wl-inline__submit"
        >
          {submitting ? (
            <>
              <Loader2 size={16} className="wl-spin" aria-hidden="true" />
              <span>Saving…</span>
            </>
          ) : (
            <>
              <span>{buttonLabel}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </>
          )}
        </button>
      </div>

      {error && (
        <p id={`${inputId}-error`} className="wl-inline__error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
};
