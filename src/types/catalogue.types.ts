/** The result of a catalogue import, previewed or applied. */

export type CatalogueImportAction = 'create' | 'update' | 'unchanged' | 'error';

/** What a cost change or deactivation reaches, so admin sees it before saving. */
export interface CatalogueImportImpact {
  /** Bundles with a line on this item. */
  bundles: number;
  /** Curated subscription plans whose box holds it. */
  curatedPlans: number;
  /** Subscribers who are not cancelled and have it in their box. */
  subscriptionBoxes: number;
}

export interface CatalogueImportRowResult {
  rowNumber: number;
  action: CatalogueImportAction;
  /** The matched item; null for a new item or an error before matching. */
  itemId: string | null;
  name: string;
  /** Fields that change on an update, as admin labels ("Cost", "Available states"). */
  changes: string[];
  errors: string[];
  warnings: string[];
  impact: CatalogueImportImpact | null;
}

export interface CatalogueImportReport {
  dryRun: boolean;
  /** True only when the rows were written. */
  applied: boolean;
  summary: Record<CatalogueImportAction, number>;
  rows: CatalogueImportRowResult[];
}
