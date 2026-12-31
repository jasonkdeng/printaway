import { describe, it, expect } from "vitest";
import { shippingReview } from "./shipping-review";

describe("shipping checks after payment", () => {
  it("normalizes a supported postal code", () => {
    expect(shippingReview("N2L3G1", "n2l 3g1", "CA")).toBe("matched");
  });
  it("holds missing, changed, foreign or unsupported addresses", () => {
    expect(shippingReview("N2L3G1", null, "CA")).toBe("hold");
    expect(shippingReview("N2L3G1", "M4Y0H8", "CA")).toBe("hold");
    expect(shippingReview("N2L3G1", "N2L3G1", "US")).toBe("hold");
    expect(shippingReview("K1A0B1", "K1A0B1", "CA")).toBe("hold");
  });
});
