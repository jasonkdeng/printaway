import { describe, expect, it } from "vitest";

import { initialCatalogProductSchema, initialCatalogProducts, priceForPrintFinish } from "./initial-catalog";

describe("initial catalog fixtures", () => {
  it("contains approved CAD base prices, material-specific finishes, content, and CAD previews", () => {
    expect(initialCatalogProducts.map((product) => initialCatalogProductSchema.parse(product).basePrice.amountMinor)).toEqual([1200, 300, 200, 300]);
    for (const product of initialCatalogProducts) {
      expect(product.colours).toEqual(["white", "black", "grey"]);
      expect(product.finishOptions.map(option => option.name)).toEqual(
        product.material === "ABS" ? ["Standard", "Glossy"] : ["Standard"],
      );
    }
    expect(initialCatalogProducts.every((product) => product.mediaStatus === "cad_preview")).toBe(true);
    expect(initialCatalogProducts.every((product) => !product.summary.includes("pending approval") && product.limitations.every((limitation) => !limitation.includes("pending approval")))).toBe(true);
    expect(initialCatalogProducts.find((product) => product.id === "monitor-riser")?.summary).toContain("90 mm");
    expect(initialCatalogProducts.find((product) => product.id === "coat-hanger")?.dimensionsMm).toEqual({ length: 400, width: 10, height: 150 });
    expect(initialCatalogProducts.find((product) => product.id === "keycap-fidget")?.limitations).toContain("Contains small parts. Choking hazard. Not for children under 3 years.");
  });

  it("only adds the glossy surcharge for ABS", () => {
    const monitorRiser = initialCatalogProductSchema.parse(initialCatalogProducts[0]);

    expect(priceForPrintFinish(monitorRiser, "Standard")).toEqual({ amountMinor: 1200, currency: "CAD" });
    expect(priceForPrintFinish(monitorRiser, "Matte")).toBeNull();
    expect(priceForPrintFinish(monitorRiser, "Glossy")).toBeNull();
    expect(priceForPrintFinish(initialCatalogProducts[2], "Glossy")).toEqual({ amountMinor: 400, currency: "CAD" });
    expect(priceForPrintFinish(monitorRiser, "Default")).toBeNull();
  });
});
