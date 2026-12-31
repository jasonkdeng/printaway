import "server-only";

import { type InitialCatalogProduct, initialCatalogProducts } from "@/features/shop/domain/initial-catalog";
import { SquareInventoryConfigurationError, SquareInventoryRepository } from "@/server/adapters/square-inventory";
import { getOptionalSquareServerConfigFromEnvironment } from "@/server/config/square";

import { getOptionalSquareVariationIdsFromEnvironment } from "./square-variation-config";

function availabilityForQuantity(quantity: number): InitialCatalogProduct["availability"] {
  if (quantity < 1) return { kind: "unavailable", label: "Sold out" };
  if (quantity <= 5) return { kind: "in_stock", quantity, label: `Only ${quantity} Left` as const };
  return { kind: "in_stock", quantity, label: "In stock" };
}

function unavailableAvailability(): InitialCatalogProduct["availability"] {
  return { kind: "unavailable", label: "Check availability" };
}

function reportInventoryConfigurationFailure(product: InitialCatalogProduct, error: SquareInventoryConfigurationError): void {
  console.error("Square inventory configuration failed", {
    productSlug: product.slug,
    code: error.code,
    message: "Verify that the Square access token, location ID, and variation ID belong to the same Square environment and merchant.",
  });
}

type InventoryProduct = InitialCatalogProduct & { stockByColour?: Record<string, number> };

export async function listCatalogWithAuthoritativeInventory(slug?: string): Promise<readonly InventoryProduct[]> {
  const config = getOptionalSquareServerConfigFromEnvironment();
  const variations = getOptionalSquareVariationIdsFromEnvironment();
  const products = initialCatalogProducts.filter(item => !slug || item.slug === slug);
  if (!config || !variations) return products;

  const repository = new SquareInventoryRepository(config);
  return Promise.all(products.map(async (product) => {
    try {
      const entries = await Promise.all(product.colours.map(async colour => {
        const level = await repository.getCurrentLevel({ variationId: variations[product.slug][colour] });
        return [colour, Math.max(0, Math.floor(level?.quantity ?? 0))] as const;
      }));
      const stockByColour = Object.fromEntries(entries);
      const quantity = entries.reduce((total, [, count]) => total + count, 0);
      return { ...product, stockByColour, availability: availabilityForQuantity(quantity) };
    } catch (error) {
      if (error instanceof SquareInventoryConfigurationError) {
        reportInventoryConfigurationFailure(product, error);
        return { ...product, availability: unavailableAvailability() };
      }
      return { ...product, availability: unavailableAvailability() };
    }
  }));
}

