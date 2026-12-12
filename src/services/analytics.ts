import posthog from 'posthog-js';

let initialized = false;

function getPostHogConfig(): { apiKey: string; host: string } {
  const apiKey = (process.env.REACT_APP_POSTHOG_KEY || '').trim();
  const host = (process.env.REACT_APP_POSTHOG_HOST || 'https://us.i.posthog.com').trim();
  return { apiKey, host };
}

/**
 * Initialize PostHog for session replay, heatmaps, scroll-depth/pageleave,
 * autocapture, and custom funnel events.
 * Safely no-ops in test environments or when REACT_APP_POSTHOG_KEY is unset.
 */
export function initAnalytics(): void {
  if (initialized || typeof window === 'undefined' || process.env.NODE_ENV === 'test') {
    return;
  }

  const { apiKey, host } = getPostHogConfig();
  if (!apiKey) {
    return;
  }

  posthog.init(apiKey, {
    api_host: host,
    person_profiles: 'identified_only',
    autocapture: true,
    capture_pageview: 'history_change',
    capture_pageleave: true,
    enable_heatmaps: true,
    disable_session_recording: false,
  });

  initialized = true;
}

export function trackEvent(eventName: string, properties?: Record<string, unknown>): void {
  if (!initialized) return;
  try {
    posthog.capture(eventName, properties);
  } catch {
    // Never block UX if analytics fails
  }
}

export function identifyWaitlistUser(
  email: string,
  properties?: Record<string, unknown>,
): void {
  if (!initialized) return;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return;
  try {
    posthog.identify(normalized, {
      email: normalized,
      ...properties,
    });
  } catch {
    // Never block UX if analytics fails
  }
}

export function resetAnalyticsUser(): void {
  if (!initialized) return;
  try {
    posthog.reset();
  } catch {
    // Never block UX if analytics fails
  }
}
