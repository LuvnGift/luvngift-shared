import { Currency } from './common.types';
import type { ReviewRatingSummary } from '../rules/reviews';

export interface BundleItem {
  id: string;
  bundleId: string;
  name: string;
  description?: string;
  quantity: number;
  /**
   * The catalogue item this line is. Null only on a line saved before bundles
   * were built from the catalogue. Carries no cost: costs are admin-only.
   */
  customItemId?: string | null;
}

export interface Bundle {
  id: string;
  occasionId: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  currency: Currency;
  estimatedDeliveryDays: number;
  images: string[];
  isActive: boolean;
  items: BundleItem[];
  // SEO content (optional) — rich copy rendered on the public bundle page.
  seoBody?: string | null;
  faqs?: Faq[] | null;
  /**
   * Approved customer reviews, embedded by the API on public bundle reads so
   * prerendered pages need no extra fetch. Null until one is approved.
   */
  rating?: ReviewRatingSummary | null;
  /**
   * The customer may edit this bundle (built from the catalogue, priced on the
   * cost stack, editing switched on). Embedded on the bundle detail read only.
   */
  editable?: boolean;
  /**
   * The sale running when the API answered, or null. Embedded on public reads
   * (prerendered pages need no extra fetch); a cached page can outlive the
   * sale, so check `isSaleLive` before showing it. Checkout applies it.
   */
  sale?: PublicBundleSale | null;
  createdAt: Date;
  updatedAt: Date;
}

/** A running sale as customers see it. Never says which sale row it is. */
export interface PublicBundleSale {
  name: string;
  percent: number;
  /** ISO instant the sale ends. */
  endsAt: string;
}

export interface Faq {
  question: string;
  answer: string;
}

export interface Occasion {
  id: string;
  name: string;
  slug: string;
  description: string;
  image?: string;
  isActive: boolean;
  bundles?: Bundle[];
  // SEO content (optional) — rich copy rendered on the public occasion page.
  seoIntro?: string | null;
  highlights?: string[];
  faqs?: Faq[] | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: Currency;
  category: string;
  stock: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
