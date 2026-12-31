/**
 * Where a visitor came from, worked out once from the page they landed on.
 *
 * The web reads the landing URL (its UTM tags) and the referring site, turns
 * them into a `TrafficSource` with `trafficSourceFromLanding`, and sends it with
 * a sign-up, an order or a subscription. The API stores it, so admin can see
 * which source brings paying customers. The app sends `APP_TRAFFIC_SOURCE`.
 *
 * Pure: no I/O and no platform APIs.
 */

/** Longest value kept for any one field (UTM values are free text in a link). */
export const TRAFFIC_FIELD_MAX = 100;
/** Longest landing path kept (path only: never the query string). */
export const LANDING_PATH_MAX = 300;
/** An order is credited to the most recent source within this many days. */
export const LAST_TOUCH_WINDOW_DAYS = 30;

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

export interface TrafficSource {
  /** e.g. google, instagram, whatsapp, direct, app. Always set, lower case. */
  source: string;
  /** e.g. organic, social, paid, referral, email, none, app. */
  medium: string | null;
  campaign: string | null;
  term: string | null;
  content: string | null;
  /** The referring site's host name only (instagram.com), never its full address. */
  referrer: string | null;
  /** The path the visitor first landed on, without its query string. */
  landingPath: string | null;
  /** ISO time of the landing. */
  at: string | null;
}

/** What the app sends: app sign-ups and orders are counted as "app". */
export const APP_TRAFFIC_SOURCE: TrafficSource = {
  source: 'app',
  medium: 'app',
  campaign: null,
  term: null,
  content: null,
  referrer: null,
  landingPath: null,
  at: null,
};

/** Sites whose visitors arrive from search results. */
const SEARCH_ENGINES: Array<[RegExp, string]> = [
  [/(^|\.)google\.[a-z.]+$/, 'google'],
  [/(^|\.)bing\.com$/, 'bing'],
  [/(^|\.)duckduckgo\.com$/, 'duckduckgo'],
  [/(^|\.)search\.yahoo\.com$|(^|\.)yahoo\.com$/, 'yahoo'],
  [/(^|\.)ecosia\.org$/, 'ecosia'],
  [/(^|\.)search\.brave\.com$/, 'brave'],
];

/** Social sites, under one name each (Instagram links arrive from l.instagram.com). */
const SOCIAL: Array<[RegExp, string]> = [
  [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)facebook\.com$|(^|\.)fb\.com$|(^|\.)fb\.me$/, 'facebook'],
  [/(^|\.)whatsapp\.com$|(^|\.)wa\.me$/, 'whatsapp'],
  [/(^|\.)t\.co$|(^|\.)twitter\.com$|(^|\.)x\.com$/, 'x'],
  [/(^|\.)tiktok\.com$/, 'tiktok'],
  [/(^|\.)linkedin\.com$|(^|\.)lnkd\.in$/, 'linkedin'],
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, 'youtube'],
  [/(^|\.)pinterest\.[a-z.]+$/, 'pinterest'],
  [/(^|\.)reddit\.com$/, 'reddit'],
  [/(^|\.)snapchat\.com$/, 'snapchat'],
  [/(^|\.)telegram\.(org|me)$|(^|\.)t\.me$/, 'telegram'],
];

/** AI assistants that link to the sites they cite. */
const AI_ASSISTANTS: Array<[RegExp, string]> = [
  [/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/, 'chatgpt'],
  [/(^|\.)perplexity\.ai$/, 'perplexity'],
  [/(^|\.)gemini\.google\.com$/, 'gemini'],
  [/(^|\.)copilot\.microsoft\.com$/, 'copilot'],
  [/(^|\.)claude\.ai$/, 'claude'],
];

/**
 * Sites our own flows pass through and come back from: Google sign-in and
 * Stripe (3-D Secure, Link). Arriving from one is not a new visit, so it is
 * treated like a page of the site; otherwise every Google sign-up would read as
 * a Google search.
 */
const PASS_THROUGH: RegExp[] = [
  /(^|\.)accounts\.google\.[a-z.]+$/,
  /(^|\.)stripe\.com$/,
  /(^|\.)stripe\.network$/,
  /(^|\.)link\.com$/,
];

/** True for a site one of our own flows passes through (see PASS_THROUGH). */
export function isPassThroughHost(host: string | null): boolean {
  return Boolean(host && PASS_THROUGH.some((p) => p.test(host)));
}

/** Trimmed, lower-cased, length-capped; empty becomes null. */
export function cleanTrafficValue(value: unknown, max = TRAFFIC_FIELD_MAX): string | null {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase().slice(0, max);
  return v === '' ? null : v;
}

/** The host name of a referrer URL without "www.", or null when it is not a URL. */
export function referrerHost(referrer: string | null | undefined): string | null {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    return host.replace(/^www\./, '') || null;
  } catch {
    return null;
  }
}

/** True when `host` is the site itself (luvngift.com, www., staging.). */
export function isOwnHost(host: string | null, ownHost: string): boolean {
  if (!host) return false;
  const own = ownHost.toLowerCase().replace(/^www\./, '');
  const h = host.replace(/^www\./, '');
  return h === own || h.endsWith(`.${own}`);
}

function match(host: string, table: Array<[RegExp, string]>): string | null {
  for (const [pattern, name] of table) if (pattern.test(host)) return name;
  return null;
}

/** AI assistants first: gemini.google.com must not read as a Google search. */
function classifyReferrer(host: string): { source: string; medium: string } {
  const ai = match(host, AI_ASSISTANTS);
  if (ai) return { source: ai, medium: 'ai' };
  const search = match(host, SEARCH_ENGINES);
  if (search) return { source: search, medium: 'organic' };
  const social = match(host, SOCIAL);
  if (social) return { source: social, medium: 'social' };
  return { source: host, medium: 'referral' };
}

export interface LandingInput {
  /** The full landing URL (its query string carries the UTM tags). */
  url: string;
  /** The referring page, as the browser reported it. */
  referrer?: string | null;
  /** The site's own host, so internal navigation is never counted as a source. */
  ownHost: string;
  /** Defaults to now. */
  at?: Date;
}

/**
 * The source of a landing, or null when it is not one (a page reached from
 * another page of the site). UTM tags win over the referrer; a landing with
 * neither is "direct" (a typed address, a bookmark, or an app such as WhatsApp
 * that sends no referrer, which is why links you share should carry UTM tags).
 */
export function trafficSourceFromLanding(input: LandingInput): TrafficSource | null {
  let url: URL;
  try {
    url = new URL(input.url);
  } catch {
    return null;
  }
  const params = url.searchParams;
  const utm = Object.fromEntries(UTM_KEYS.map((k) => [k, cleanTrafficValue(params.get(k))])) as Record<
    (typeof UTM_KEYS)[number],
    string | null
  >;
  const host = referrerHost(input.referrer);
  const external = host && !isOwnHost(host, input.ownHost) && !isPassThroughHost(host) ? host : null;

  if (!utm.utm_source && host && !external) return null; // internal navigation
  const fromReferrer = external ? classifyReferrer(external) : null;
  return {
    source: utm.utm_source ?? fromReferrer?.source ?? 'direct',
    medium: utm.utm_medium ?? (utm.utm_source ? null : fromReferrer?.medium ?? 'none'),
    campaign: utm.utm_campaign,
    term: utm.utm_term,
    content: utm.utm_content,
    referrer: external,
    landingPath: url.pathname.slice(0, LANDING_PATH_MAX),
    at: (input.at ?? new Date()).toISOString(),
  };
}

/**
 * Whether a new landing should replace the stored "last touch". A direct visit
 * never overwrites a real source: someone who clicked an Instagram ad and came
 * back the next day by typing the address still counts as Instagram.
 */
export function replacesLastTouch(next: TrafficSource, current: TrafficSource | null): boolean {
  if (!current) return true;
  return next.source !== 'direct';
}

/** True while a stored touch is recent enough to credit an order with. */
export function isWithinLastTouchWindow(touch: TrafficSource | null, now: Date = new Date()): boolean {
  if (!touch?.at) return false;
  const at = new Date(touch.at).getTime();
  if (Number.isNaN(at)) return false;
  return now.getTime() - at <= LAST_TOUCH_WINDOW_DAYS * 24 * 60 * 60 * 1000;
}

/** "instagram / social", "google / organic", "direct". */
export function trafficSourceLabel(t: Pick<TrafficSource, 'source' | 'medium'>): string {
  return t.medium && t.medium !== 'none' ? `${t.source} / ${t.medium}` : t.source;
}

// ── Analytics consent by region ───────────────────────────────────────────────

/**
 * Whether a visitor in `country` (ISO 3166-1, e.g. "CA") and `region` (the
 * subdivision, e.g. "QC") must say yes before analytics run, given the
 * countries where analytics may run by default (with a clear way to turn them
 * off). Quebec always needs a yes (Law 25: tracking is off until switched on),
 * and an unknown country is treated as needing one.
 */
export function analyticsConsentRequired(
  country: string | null | undefined,
  region: string | null | undefined,
  defaultOnCountries: readonly string[],
): boolean {
  const c = country?.trim().toUpperCase();
  if (!c) return true;
  if (c === 'CA' && region?.trim().toUpperCase() === 'QC') return true;
  return !defaultOnCountries.map((x) => x.trim().toUpperCase()).includes(c);
}

/** "US,CA" (an environment setting) → ["US", "CA"]; anything malformed is dropped. */
export function parseCountryList(value: string | null | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((x) => x.trim().toUpperCase())
    .filter((x) => /^[A-Z]{2}$/.test(x));
}
