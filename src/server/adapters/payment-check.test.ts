import { describe, expect, it } from "vitest";
import { paymentMatches } from "./payment-check";
import { privateUploadBucketReady } from "./supabase-studio";

const expected = { id: "checkout", square_order_id: "order", square_payment_id: null,
  merchandise_subtotal_minor: 300, shipping_minor: 500, currency: "CAD" };
const cad = (amount: number) => ({ amount, currency: "CAD" });
const order = { id: "order", reference_id: "checkout", location_id: "shop", total_money: cad(904),
  total_tax_money: cad(104), net_amount_due_money: cad(0), tenders: [{ payment_id: "payment", amount_money: cad(904) }] };

describe("payment reconciliation", () => {
  it("matches only a settled CAD tender for the recorded checkout, shipping and tax", () => {
    expect(paymentMatches({ order }, expected, "payment", "shop")).toBe(true);
    expect(paymentMatches({ order }, { ...expected, square_payment_id: "previous" }, "payment", "shop")).toBe(false);
  });

  it.each([{ id: "other" }, { reference_id: "other" }, { location_id: "other" }, { total_money: cad(900) },
    { total_money: { currency: "USD", amount: 904 } }, { net_amount_due_money: cad(50) },
    { tenders: [] }, { tenders: [{ payment_id: "other", amount_money: cad(904) }] },
    { tenders: [{ payment_id: "payment", amount_money: cad(900) }] }])("rejects mismatch %j", (change) => {
    expect(paymentMatches({ order: { ...order, ...change } }, expected, "payment", "shop")).toBe(false);
  });
});

it("blocks upload grants for public, missing, unlimited or oversized buckets", () => {
  const max = 10 * 1024 * 1024;
  expect(privateUploadBucketReady({ public: false, file_size_limit: max })).toBe(true);
  for (const bucket of [null, { public: true, file_size_limit: max }, { public: false }, { public: false, file_size_limit: max + 1 }]) {
    expect(privateUploadBucketReady(bucket)).toBe(false);
  }
});
