import type { SaleStatus } from '../rules/sales';

/** A bundle in a sale, as admin sees it: the price before and after. */
export interface AdminSaleBundle {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  /** US$ cents, before the sale. */
  price: number;
  salePrice: number;
}

/** A sale as GET /admin/sales and /admin/sales/:id return it. */
export interface AdminSale {
  id: string;
  name: string;
  percent: number;
  startsAt: string;
  endsAt: string;
  status: SaleStatus;
  bundleCount: number;
  /** Paid orders placed in this sale. */
  paidOrders: number;
  createdAt: string;
  updatedAt: string;
  /** On the detail read only. */
  bundles?: AdminSaleBundle[];
}

/**
 * Why a bundle cannot be in a sale. A sale write is all or nothing: any refusal
 * means nothing was saved, and the answer lists every one.
 */
export interface SaleRefusal {
  bundleId: string;
  bundleName: string;
  reason: 'BELOW_COST' | 'LEGACY_CAP' | 'OVERLAP' | 'UNAVAILABLE';
  message: string;
  /** The largest percent this bundle can take (BELOW_COST, LEGACY_CAP). */
  maxPercent?: number;
  /** The other sale (OVERLAP). */
  otherSaleName?: string;
}

/** POST /admin/sales/check. A write with any refusal is refused (409/422) and saves nothing. */
export interface SaleCheckResult {
  bundles: AdminSaleBundle[];
  refusals: SaleRefusal[];
}
