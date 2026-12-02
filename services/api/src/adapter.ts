import type { Catalog } from "@parallel/shared";
import { presentCatalog } from "./present";
import type { OperatorView, ServingAdapter } from "./serving";

/**
 * Returns the fictional sample.
 * The public catalog hides advertorials. GET /v1/review still shows them.
 */
export class StaticCatalogAdapter implements ServingAdapter {
  constructor(private readonly catalog: Catalog) {}

  async load(): Promise<Catalog> {
    return this.present("public");
  }

  async review(): Promise<Catalog> {
    return this.present("review");
  }

  operatorView(): OperatorView {
    return {
      mode: "sample",
      sources: this.catalog.sources.map((source) => ({
        ...source,
        feeds: [],
        countSeparately: source.countSeparately ?? false,
      })),
      feeds: [],
    };
  }

  private present(visibility: "public" | "review"): Catalog {
    const verified = new Set(this.catalog.sources.map((source) => source.id));
    return presentCatalog({ ...this.catalog, origin: "sample" }, verified, visibility);
  }
}
