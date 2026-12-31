import { z } from 'zod';
import { LANDING_PATH_MAX, TRAFFIC_FIELD_MAX } from '../rules/traffic-source';

const field = z.string().trim().toLowerCase().max(TRAFFIC_FIELD_MAX).nullable().optional();

/**
 * Where a visitor came from (`TrafficSource`, rules/traffic-source), sent with
 * a sign-up, an order or a subscription. Optional everywhere. The web keeps it
 * across visits only when analytics are allowed; otherwise it sends just the
 * landing of the current visit, held in memory, or nothing.
 */
export const trafficSourceSchema = z.object({
  source: z.string().trim().toLowerCase().min(1).max(TRAFFIC_FIELD_MAX),
  medium: field,
  campaign: field,
  term: field,
  content: field,
  referrer: field,
  landingPath: z.string().trim().max(LANDING_PATH_MAX).regex(/^\//, 'A path').nullable().optional(),
  at: z.string().datetime().nullable().optional(),
});

/**
 * The browser's Google Analytics ids, so the API can report the purchase to
 * GA4 itself once payment is confirmed (a buyer who closes the tab straight
 * after paying is still counted). Sent only when analytics are allowed.
 */
export const gaIdsSchema = z.object({
  /** The `_ga` cookie's client id: "1234567890.1234567890". */
  clientId: z.string().regex(/^\d{1,20}\.\d{1,20}$/),
  /** The current GA4 session id (digits). */
  sessionId: z.string().regex(/^\d{1,20}$/).optional(),
});

/** Fields every sign-up, order and subscription request may carry. */
export const trafficFields = {
  trafficSource: trafficSourceSchema.optional(),
};

/** Orders also carry the GA ids (purchases are reported from the server). */
export const orderTrafficFields = {
  ...trafficFields,
  ga: gaIdsSchema.optional(),
};

export const DEVICE_TYPES = ['mobile', 'tablet', 'desktop'] as const;

/**
 * One arrival on the site, counted by our web server (no cookie, no id: a
 * count, not a person). Sent server to server with the trusted-server header.
 */
export const landingEventSchema = z.object({
  source: z.string().trim().toLowerCase().min(1).max(TRAFFIC_FIELD_MAX),
  medium: field,
  campaign: field,
  referrer: field,
  landingPath: z.string().trim().min(1).max(LANDING_PATH_MAX).regex(/^\//, 'A path'),
  /** ISO 3166-1 alpha-2, or null when unknown. */
  country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).nullable().optional(),
  device: z.enum(DEVICE_TYPES),
});

export const CONSENT_ANSWERS = ['all', 'essential'] as const;

/** A cookie-banner answer, counted per day and country (no id). */
export const consentAnswerSchema = z.object({
  answer: z.enum(CONSENT_ANSWERS),
  /** Whether the visitor's region needed a yes first, or saw a notice with "Turn off". */
  consentRequired: z.boolean(),
});

/** The same answer as the web server forwards it to the API, with the visitor's country. */
export const consentAnswerEventSchema = consentAnswerSchema.extend({
  country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).nullable().optional(),
});

export const trafficReportQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).optional().default(30),
});

export type TrafficSourceInput = z.infer<typeof trafficSourceSchema>;
export type GaIdsInput = z.infer<typeof gaIdsSchema>;
export type LandingEventInput = z.infer<typeof landingEventSchema>;
export type ConsentAnswerInput = z.infer<typeof consentAnswerSchema>;
export type ConsentAnswerEventInput = z.infer<typeof consentAnswerEventSchema>;
