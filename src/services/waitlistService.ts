export type WaitlistCtaSource =
  | 'hero'
  | 'navbar'
  | 'demo_stage'
  | 'demo_live_voice'
  | 'how_it_works'
  | 'success_section'
  | 'closing_card'
  | 'footer'
  | 'modal';

export interface WaitlistAttribution {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  utmTerm: string;
  referralCode: string;
  referrer: string;
  landingPath: string;
}

export interface WaitlistDiscoveryData {
  role: string;
  hardestSubject: string;
  currentWorkarounds: string[];
  openToChat: boolean;
}

export interface WaitlistStoredRecord {
  email: string;
  joinedAt: string;
  alreadyRegistered?: boolean;
  completedDiscovery: boolean;
  discovery?: WaitlistDiscoveryData;
}

export interface SubmitEmailParams {
  email: string;
  ctaSource: WaitlistCtaSource;
  demoInteracted: boolean;
  demoSubjectTried: string | null;
  honeypot?: string;
}

export interface SubmitEmailResult {
  ok: boolean;
  status: 'created' | 'already_registered' | 'local_preview';
  email: string;
  error?: string;
}

export interface UpdateDiscoveryParams {
  email: string;
  discovery: WaitlistDiscoveryData;
  ctaSource: WaitlistCtaSource;
  demoInteracted: boolean;
  demoSubjectTried: string | null;
}

export interface UpdateDiscoveryResult {
  ok: boolean;
  error?: string;
}

export const ROLE_OPTIONS = [
  'University / College',
  'Med / Grad / Law',
  'High School / AP',
  'Self-learner',
  'Educator / Tutor',
] as const;

export const SUBJECT_QUICK_PICKS = [
  'Calculus / Math',
  'Biology / Med',
  'Computer Science',
  'Physics / Engineering',
  'Economics / Finance',
  'Dense readings',
] as const;

export const WORKAROUND_OPTIONS = [
  {
    id: 'chatgpt',
    label: 'ChatGPT / AI chat',
    hint: 'Still feels like walls of text',
  },
  {
    id: 'youtube',
    label: 'YouTube videos',
    hint: 'Too long or doesn’t match my slides',
  },
  {
    id: 'rereading',
    label: 'Rereading PDFs & notes',
    hint: 'Highlighting the same page twice',
  },
  {
    id: 'flashcards',
    label: 'Flashcards / Anki',
    hint: 'Memorizing before it truly clicks',
  },
  {
    id: 'tutor',
    label: 'Paid tutor or study group',
    hint: 'Already spending time or money on help',
  },
] as const;

export const DEMO_SUBJECT_TO_PICK: Record<string, string> = {
  calculus: 'Calculus / Math',
  biology: 'Biology / Med',
  cs: 'Computer Science',
};

const STORAGE_KEY = 'lucid_waitlist_v1';
const ATTRIBUTION_KEY = 'lucid_attribution_v1';
const REQUEST_TIMEOUT_MS = 12000;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  return EMAIL_PATTERN.test(normalizeEmail(raw));
}

export function getWaitlistEndpoint(): string {
  return (process.env.REACT_APP_WAITLIST_ENDPOINT || '').trim();
}

export function getFounderBookingUrl(): string {
  return (process.env.REACT_APP_FOUNDER_BOOKING_URL || '').trim();
}

export function captureAttribution(): WaitlistAttribution {
  const empty: WaitlistAttribution = {
    utmSource: '',
    utmMedium: '',
    utmCampaign: '',
    utmContent: '',
    utmTerm: '',
    referralCode: '',
    referrer: '',
    landingPath: '/',
  };

  if (typeof window === 'undefined') {
    return empty;
  }

  let existing: Partial<WaitlistAttribution> = {};
  try {
    const raw = window.sessionStorage.getItem(ATTRIBUTION_KEY);
    if (raw) {
      existing = JSON.parse(raw) as Partial<WaitlistAttribution>;
    }
  } catch {
    // Ignore storage read errors in private browsing modes
  }

  const params = new URLSearchParams(window.location.search);
  const next: WaitlistAttribution = {
    utmSource: params.get('utm_source') || existing.utmSource || '',
    utmMedium: params.get('utm_medium') || existing.utmMedium || '',
    utmCampaign: params.get('utm_campaign') || existing.utmCampaign || '',
    utmContent: params.get('utm_content') || existing.utmContent || '',
    utmTerm: params.get('utm_term') || existing.utmTerm || '',
    referralCode: params.get('ref') || existing.referralCode || '',
    referrer: existing.referrer || (document.referrer && !document.referrer.includes(window.location.host) ? document.referrer : ''),
    landingPath: existing.landingPath || window.location.pathname || '/',
  };

  try {
    window.sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors
  }

  return next;
}

export function getStoredWaitlistRecord(): WaitlistStoredRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WaitlistStoredRecord;
    if (parsed && typeof parsed.email === 'string' && parsed.email.length > 3) {
      return parsed;
    }
  } catch {
    // Ignore corrupted storage
  }
  return null;
}

export function saveStoredWaitlistRecord(record: WaitlistStoredRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredWaitlistRecord(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function postToEndpoint(
  endpoint: string,
  payload: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const isAppsScript = /script\.google\.com/i.test(endpoint);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      redirect: 'follow',
      signal: controller.signal,
      // Google Apps Script does not reply to CORS preflight (OPTIONS) for application/json.
      // text/plain;charset=utf-8 keeps it a CORS simple request while delivering clean JSON text.
      headers: {
        'Content-Type': isAppsScript ? 'text/plain;charset=utf-8' : 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const text = await response.text();
    if (!text) {
      return { ok: true };
    }

    try {
      return JSON.parse(text) as Record<string, unknown>;
    } catch {
      // Some form providers return plain text/HTML 200 OK on success
      return { ok: true };
    }
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function submitWaitlistEmail(
  params: SubmitEmailParams,
): Promise<SubmitEmailResult> {
  const email = normalizeEmail(params.email);

  if (!isValidEmail(email)) {
    return {
      ok: false,
      status: 'local_preview',
      email,
      error: 'Please enter a valid email address.',
    };
  }

  // Silent honeypot protection against automated bots
  if (params.honeypot && params.honeypot.trim().length > 0) {
    return { ok: true, status: 'created', email };
  }

  const attribution = captureAttribution();
  const endpoint = getWaitlistEndpoint();

  const payload = {
    action: 'signup',
    email,
    ctaSource: params.ctaSource,
    demoInteracted: params.demoInteracted,
    demoSubjectTried: params.demoSubjectTried || '',
    ...attribution,
    submittedAt: new Date().toISOString(),
  };

  if (!endpoint) {
    if (process.env.NODE_ENV !== 'test') {
      // Helpful notice for the founder during local preview before wiring Apps Script
      console.info(
        '[Lucid Waitlist] Local preview mode (set REACT_APP_WAITLIST_ENDPOINT in .env to persist to Google Sheets):',
        payload,
      );
    }

    const existing = getStoredWaitlistRecord();
    const isDuplicate = Boolean(existing && existing.email === email);

    saveStoredWaitlistRecord({
      email,
      joinedAt: existing?.joinedAt || new Date().toISOString(),
      alreadyRegistered: isDuplicate,
      completedDiscovery: existing?.completedDiscovery || false,
      discovery: existing?.discovery,
    });

    return {
      ok: true,
      status: isDuplicate ? 'already_registered' : 'local_preview',
      email,
    };
  }

  try {
    const data = await postToEndpoint(endpoint, payload);
    if (data.ok === false) {
      return {
        ok: false,
        status: 'local_preview',
        email,
        error:
          typeof data.error === 'string'
            ? data.error
            : 'We couldn’t save your spot just yet. Please try again.',
      };
    }

    const alreadyRegistered = data.status === 'already_registered';
    const existing = getStoredWaitlistRecord();

    saveStoredWaitlistRecord({
      email,
      joinedAt: existing?.email === email ? existing.joinedAt : new Date().toISOString(),
      alreadyRegistered,
      completedDiscovery:
        existing?.email === email ? existing.completedDiscovery : false,
      discovery: existing?.email === email ? existing.discovery : undefined,
    });

    return {
      ok: true,
      status: alreadyRegistered ? 'already_registered' : 'created',
      email,
    };
  } catch {
    return {
      ok: false,
      status: 'local_preview',
      email,
      error: 'Couldn’t reach the waitlist right now. Check your connection and try once more.',
    };
  }
}

export async function updateWaitlistDiscovery(
  params: UpdateDiscoveryParams,
): Promise<UpdateDiscoveryResult> {
  const email = normalizeEmail(params.email);
  const attribution = captureAttribution();
  const endpoint = getWaitlistEndpoint();

  const payload = {
    action: 'discovery',
    email,
    role: params.discovery.role,
    hardestSubject: params.discovery.hardestSubject.trim(),
    currentWorkaround: params.discovery.currentWorkarounds.join('; '),
    openToChat: params.discovery.openToChat,
    ctaSource: params.ctaSource,
    demoInteracted: params.demoInteracted,
    demoSubjectTried: params.demoSubjectTried || '',
    ...attribution,
    updatedAt: new Date().toISOString(),
  };

  if (!endpoint) {
    if (process.env.NODE_ENV !== 'test') {
      console.info('[Lucid Waitlist] Discovery saved (local preview mode):', payload);
    }

    const existing = getStoredWaitlistRecord();
    saveStoredWaitlistRecord({
      email,
      joinedAt: existing?.joinedAt || new Date().toISOString(),
      alreadyRegistered: existing?.alreadyRegistered,
      completedDiscovery: true,
      discovery: params.discovery,
    });
    return { ok: true };
  }

  try {
    const data = await postToEndpoint(endpoint, payload);
    if (data.ok === false) {
      return {
        ok: false,
        error:
          typeof data.error === 'string'
            ? data.error
            : 'Couldn’t save your preferences right now. Your email is already safely on the list.',
      };
    }

    const existing = getStoredWaitlistRecord();
    saveStoredWaitlistRecord({
      email,
      joinedAt: existing?.joinedAt || new Date().toISOString(),
      alreadyRegistered: existing?.alreadyRegistered,
      completedDiscovery: true,
      discovery: params.discovery,
    });

    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'Couldn’t save your answers right now — don’t worry, your email is already saved on the waitlist.',
    };
  }
}
