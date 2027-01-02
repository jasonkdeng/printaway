import "server-only";

import { z } from "zod";

import type { SquareServerConfig } from "@/server/config/square";
import { apiBaseUrl, SQUARE_API_VERSION } from "./square-checkout";

const money = z.object({ amount: z.number().int().nonnegative(), currency: z.literal("CAD") });
const orderSchema = z.object({
  order: z.object({
    id: z.string(), reference_id: z.string(), location_id: z.string(),
    total_money: money, total_tax_money: money, net_amount_due_money: money,
    tenders: z.array(z.object({ payment_id: z.string(), amount_money: money })),
  }),
});

type Expected = {
  id: string; square_order_id: string; merchandise_subtotal_minor: number;
  shipping_minor: number; currency: string; square_payment_id: string | null;
};

export function paymentMatches(data: unknown, expected: Expected, paymentId: string, locationId: string) {
  const parsed = orderSchema.safeParse(data);
  if (!parsed.success || expected.currency !== "CAD") return false;
  const { order } = parsed.data;
  const total = expected.merchandise_subtotal_minor + expected.shipping_minor + order.total_tax_money.amount;
  return total > 0 && order.id === expected.square_order_id && order.reference_id === expected.id
    && order.location_id === locationId && order.total_money.amount === total
    && order.net_amount_due_money.amount === 0 && order.tenders.length === 1
    && order.tenders[0]?.payment_id === paymentId && order.tenders[0].amount_money.amount === total
    && (expected.square_payment_id === null || expected.square_payment_id === paymentId);
}

export async function verifyCompletedOrder(config: SquareServerConfig, expected: Expected, paymentId: string) {
  const path = "/v2/orders/" + encodeURIComponent(expected.square_order_id);
  const response = await fetch(new URL(path, apiBaseUrl(config.SQUARE_ENVIRONMENT)), {
    headers: { Authorization: "Bearer " + config.SQUARE_ACCESS_TOKEN, "Square-Version": SQUARE_API_VERSION },
    redirect: "error", cache: "no-store", signal: AbortSignal.timeout(5000),
  });
  if (!response.ok || !paymentMatches(await response.json(), expected, paymentId, config.SQUARE_LOCATION_ID)) {
    throw new Error("order_verification_failed");
  }
}
