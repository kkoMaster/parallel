import type { Catalog, CatalogAdapter } from "@parallel/shared";

/**
 * Returns a catalog already in memory.
 * Replace this when you connect sources you run yourself.
 * Do not fetch or store full article bodies here.
 */
export class StaticCatalogAdapter implements CatalogAdapter {
  constructor(private readonly catalog: Catalog) {}

  async load(): Promise<Catalog> {
    return this.catalog;
  }
}
