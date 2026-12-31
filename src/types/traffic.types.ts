/**
 * Admin → Sources: what each source brought in over a period, from three
 * places, so a gap between them shows where visitors are lost:
 *  - `landings`: arrivals counted by our web server, every visitor included
 *    (counts, not people);
 *  - `signups`: accounts by the source that first brought the person in;
 *  - `orders` / `subscriptions`: paid orders (CA$ revenue) by the most recent
 *    source before buying, and subscriptions started.
 * A row's `source` "unknown" is everything with no source recorded: visitors
 * who declined analytics, and anything from before tracking existed.
 */
export interface TrafficReportRow {
  source: string;
  medium: string | null;
  campaign: string | null;
  landings: number;
  signups: number;
  /** Paid orders (bundles and custom gifts; subscription deliveries count under subscriptions). */
  paidOrders: number;
  subscriptions: number;
  /** CA$ cents: paid orders plus every paid subscription charge in the period. */
  revenueCad: number;
}

export interface TrafficCountryRow {
  /** ISO 3166-1 alpha-2, or null when unknown. */
  country: string | null;
  landings: number;
  signups: number;
  paidOrders: number;
  revenueCad: number;
}

export interface TrafficLandingPageRow {
  landingPath: string;
  landings: number;
}

export interface TrafficReport {
  days: number;
  since: string;
  totals: {
    landings: number;
    signups: number;
    paidOrders: number;
    subscriptions: number;
    revenueCad: number;
  };
  rows: TrafficReportRow[];
  /** Arrivals by visitor country; orders by billing country. */
  countries: TrafficCountryRow[];
  landingPages: TrafficLandingPageRow[];
  devices: { device: string; landings: number }[];
  /** Cookie-banner answers: how much of the traffic analytics can see. */
  consent: { all: number; essential: number };
}
