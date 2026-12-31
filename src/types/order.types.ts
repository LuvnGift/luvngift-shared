import type { QuoteStatus } from './custom-order.types';
import { Currency, OrderStatus } from './common.types';

export interface OrderItem {
  id: string;
  orderId: string;
  customItemId?: string;
  name: string;
  price: number;
  quantity: number;
}

export interface OrderPayment {
  id: string;
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED';
  stripePaymentIntentId: string;
  amount: number;
  currency: string;
}

/**
 * An order as the API returns it. A customer's reads go through
 * PUBLIC_ORDER_SELECT in the API, so the admin-only fields below are absent
 * from them; admin reads include them.
 */
export interface Order {
  id: string;
  userId: string;
  bundleId?: string;
  addressId?: string | null;
  /** Set when a subscription delivery made this order. */
  subscriptionId?: string | null;
  /** Admin reads only. */
  vendorId?: string;
  status: OrderStatus;
  /** A custom gift request's negotiation stage; null on every other order. */
  quoteStatus?: QuoteStatus | null;
  recipientName: string;
  recipientPhone: string;
  deliveryStreet: string;
  deliveryCity: string;
  deliveryState: string;
  deliveryCountry: string;
  personalMessage?: string;
  specialInstructions?: string;
  /** The day the buyer asked for. Null/absent when they chose none. */
  preferredDeliveryDate?: Date;
  /**
   * The delivery window promised when the order was placed (first and last
   * day). Set on bundle orders and subscription deliveries; absent on custom
   * gift requests and on orders from before it was recorded.
   */
  deliveryWindowFrom?: Date | null;
  deliveryWindowTo?: Date | null;
  subtotal: number;
  tax: number;
  total: number;
  currency: Currency;
  /** Exchange rate to CAD at the time the order was created (1.0 for CAD orders) */
  cadExchangeRate?: number;
  /** Admin reads only. */
  adminNotes?: string;
  /** Admin reads only. */
  isFlagged?: boolean;
  pointsRedeemed?: number;
  pointsDiscount?: number;
  /** Proof of delivery: the photo, when it was taken, and the vendor's note. */
  deliveryProofUrl?: string | null;
  deliveryProofAt?: string | null;
  deliveryProofNote?: string | null;
  /** When the recipient confirmed with the delivery code. */
  recipientConfirmedAt?: string | null;
  /**
   * The invoice, once the PDF is generated. It carries no file URL: a client
   * asks for a short-lived download link (`InvoiceDownloadLink`) when the
   * person clicks, so the PDF is only ever served from our own domain.
   */
  invoice?: OrderInvoice | null;
  /** The sale the bundle was bought in, and its percent at checkout (`subtotal` is already the sale price). */
  sale?: { name: string } | null;
  salePercent?: number | null;
  items: OrderItem[];
  payment?: OrderPayment;
  createdAt: Date;
  updatedAt: Date;
}

/** What a customer's order says about its invoice. */
export interface OrderInvoice {
  invoiceNumber: string;
  createdAt: string;
}

/**
 * `GET /orders/:id/invoice-link` (customer) and `/admin/orders/:id/invoice-link`:
 * a link on our domain that serves the PDF until `expiresAt`. Open it straight
 * away; it is minted per click and never stored.
 */
export interface InvoiceDownloadLink {
  url: string;
  expiresAt: string;
}

/** Admin reads only. `pdfUrl` is where the file is stored, not a link to give out. */
export interface Invoice {
  id: string;
  orderId: string;
  invoiceNumber: string;
  pdfUrl?: string;
  emailedAt?: Date;
  createdAt: Date;
}
