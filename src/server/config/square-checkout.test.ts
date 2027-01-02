import { describe, expect, it } from "vitest";

import { getSquareCheckoutConfig, canUseSquareCheckout } from "./square-checkout";

describe("Square checkout configuration", () => {
  it("prevents preview or local deployments from creating real payments", () => {
    const enabled = { SQUARE_CHECKOUT_ENABLED: "true", SQUARE_ENVIRONMENT: "production", PRODUCTION_TAX_CONFIRMED: "true" };
    expect(canUseSquareCheckout({ ...enabled, VERCEL_ENV: "preview" })).toBe(false);
    expect(canUseSquareCheckout(enabled)).toBe(false);
    expect(canUseSquareCheckout({ ...enabled, VERCEL_ENV: "production" })).toBe(false);
    expect(canUseSquareCheckout({ ...enabled, VERCEL_ENV: "production", PRINTAWAY_LIVE_PAYMENTS: "true" })).toBe(true);
  });

  it("permits sandbox only with an explicitly isolated preview data environment", () => {
    const enabled = { SQUARE_CHECKOUT_ENABLED: "true", SQUARE_ENVIRONMENT: "sandbox", VERCEL_ENV: "preview" };
    expect(canUseSquareCheckout(enabled)).toBe(false);
    expect(canUseSquareCheckout({ ...enabled, PRINTAWAY_PREVIEW_ISOLATED: "true" })).toBe(true);
  });

  it("parses the complete server-only checkout configuration", () => {
    expect(getSquareCheckoutConfig({
      SQUARE_CHECKOUT_ENABLED: "true",
      SQUARE_CHECKOUT_RETURN_URL: "https://localhost:3000/checkout/return",
      SQUARE_WEBHOOK_NOTIFICATION_URL: "https://example.ngrok.app/api/webhooks/square",
      SQUARE_WEBHOOK_SIGNATURE_KEY: "signature-key",
    }).SQUARE_CHECKOUT_ENABLED).toBe(true);
  });

  it("allows signed webhooks while checkout defaults to off", () => {
    const config = { SQUARE_CHECKOUT_RETURN_URL: "https://example.org/return", SQUARE_WEBHOOK_NOTIFICATION_URL: "https://example.org/webhooks", SQUARE_WEBHOOK_SIGNATURE_KEY: "test" };
    expect(getSquareCheckoutConfig(config).SQUARE_CHECKOUT_ENABLED).toBe(false);
    expect(() => getSquareCheckoutConfig({ ...config, SQUARE_WEBHOOK_NOTIFICATION_URL: "http://example.org/webhooks" })).toThrow();
  });

  it("rejects an incomplete or non-HTTPS production-style boundary", () => {
    expect(() => getSquareCheckoutConfig({
      SQUARE_CHECKOUT_ENABLED: "true",
      SQUARE_CHECKOUT_RETURN_URL: "not-a-url",
    })).toThrow();
  });
});
