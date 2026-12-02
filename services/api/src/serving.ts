import type { Catalog, CatalogAdapter, Source } from "@parallel/shared";

export type OperatorFeed = {
  sourceId: string;
  feed: string;
  skipped: boolean;
  lastStatus?: number;
  lastError?: string;
  lastSuccessAt?: string;
  lastAttemptAt?: string;
  nextAttemptAt?: string;
  consecutiveFailures: number;
};

export type OperatorSource = Source & {
  feeds: string[];
  countSeparately: boolean;
};

export type OperatorView = {
  mode: "sample" | "feeds";
  sources: OperatorSource[];
  feeds: OperatorFeed[];
};

export interface ServingAdapter extends CatalogAdapter {
  /** Public catalog. Advertorials are removed. */
  load(): Promise<Catalog>;
  /** Same stories, with filtered advertorials for the operator. */
  review(): Promise<Catalog>;
  operatorView(): OperatorView;
}
