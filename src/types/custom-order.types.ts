import type { Currency } from './common.types';
import type { OrderKind } from '../rules/order-messages';

/**
 * The order conversation, as the API sends it to the customer (web and mobile)
 * and to admin. Every order kind has the message thread; only a custom gift
 * request (request → quote → accept → pay) has quotes.
 */

export const QUOTE_STATUSES = ['AWAITING_QUOTE', 'QUOTED', 'CHANGES_REQUESTED', 'ACCEPTED', 'DECLINED'] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_RESPONSES = ['PENDING', 'ACCEPTED', 'CHANGES_REQUESTED', 'DECLINED', 'SUPERSEDED'] as const;
export type QuoteResponse = (typeof QUOTE_RESPONSES)[number];

export type QuoteAction = 'ACCEPT' | 'REQUEST_CHANGES' | 'DECLINE';

/**
 * Where an admin may send a (new) quote from. DECLINED is included: a decline
 * keeps the request open so a new quote can win the customer back; cancelling
 * is a separate admin action.
 */
export const QUOTABLE_STATUSES: readonly QuoteStatus[] = ['AWAITING_QUOTE', 'QUOTED', 'CHANGES_REQUESTED', 'DECLINED'];

export interface CustomOrderQuote {
  id: string;
  round: number;
  subtotal: number;
  tax: number;
  total: number;
  currency: Currency;
  scope: string;
  note: string | null;
  isFinal: boolean;
  response: QuoteResponse;
  customerComment: string | null;
  respondedAt: string | null;
  createdAt: string;
}

export interface OrderMessage {
  id: string;
  author: 'CUSTOMER' | 'ADMIN';
  body: string;
  createdAt: string;
}

export interface OrderConversation {
  kind: OrderKind;
  /** Null on bundle and subscription orders, which have no quotes. */
  quoteStatus: QuoteStatus | null;
  /** Always empty unless `kind` is CUSTOM. */
  quotes: CustomOrderQuote[];
  messages: OrderMessage[];
  /** Why a new message cannot be posted now (`orderMessagingBlock`), or null. */
  messagingBlock: string | null;
  /** Admin view only: the buyer's tax rate, so a quote can be previewed. */
  tax?: { rate: number; label: string };
  /** Admin view only: the Head of Partner Network's current goods cost, if any. */
  costProposal?: AdminCostProposal | null;
}

/** One stream of messages and quote events, oldest first. */
export type TimelineEntry =
  | { kind: 'message'; at: string; message: OrderMessage }
  | { kind: 'quote'; at: string; quote: CustomOrderQuote }
  | { kind: 'response'; at: string; quote: CustomOrderQuote };

/** One cost-of-goods proposal from the Head of Partner Network. Naira only, kobo. */
export interface CustomCostProposalView {
  id: string;
  goodsNgn: number;
  note: string | null;
  suggestedPartner: { id: string; name: string } | null;
  createdByName: string;
  createdAt: string;
}

/** A custom request as staff see it: what is asked and where, never the buyer or their budget. */
export interface OpsCustomRequest {
  id: string;
  reference: string;
  createdAt: string;
  quoteStatus: QuoteStatus;
  /** The request text without its Budget line. */
  request: string;
  deliveryCity: string;
  deliveryState: string;
  preferredDeliveryDate: string | null;
  latestProposal: CustomCostProposalView | null;
  /** Why a cost cannot be proposed now, or null. */
  proposalBlock: string | null;
}

/** One custom request for staff, with the partners covering its state (who may be suggested). */
export interface OpsCustomRequestDetail extends OpsCustomRequest {
  partners: { id: string; name: string }[];
}

/**
 * The latest proposal on the admin conversation, with what the customer would
 * pay if it were quoted at the settings defaults (packaging, platform share,
 * HIGH band fee, today's rate), in the ORDER's currency. Null when no rate.
 */
export interface AdminCostProposal extends CustomCostProposalView {
  suggestedSubtotal: number | null;
  currency: string;
}
