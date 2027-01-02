import { NextRequest, NextResponse } from "next/server";

import { parseSquarePaymentUpdatedEvent, verifySquareWebhookSignature } from "@/server/adapters/square-webhook";
import { verifyCompletedOrder } from "@/server/adapters/payment-check";
import { getSquareServerConfigFromEnvironment } from "@/server/config/square";
import { createSupabaseCheckoutRepository, findPaymentOrder, reviewPaidOrder } from "@/server/adapters/supabase-checkout";
import { getOptionalSquareCheckoutConfigFromEnvironment, squarePaymentEnvironmentSafe } from "@/server/config/square-checkout";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const config = getOptionalSquareCheckoutConfigFromEnvironment();
  if (!config || !squarePaymentEnvironmentSafe()) return NextResponse.json({ kind: "webhook_unavailable" }, { status: 503 });

  const rawBody = await request.text();
  const valid = verifySquareWebhookSignature({
    rawBody,
    signature: request.headers.get("x-square-hmacsha256-signature"),
    signatureKey: config.SQUARE_WEBHOOK_SIGNATURE_KEY,
    notificationUrl: config.SQUARE_WEBHOOK_NOTIFICATION_URL,
  });
  if (!valid) return NextResponse.json({ kind: "invalid_signature" }, { status: 403 });

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ kind: "invalid_event" }, { status: 400 });
  }
  const event = parseSquarePaymentUpdatedEvent(parsedBody);
  if (!event) return NextResponse.json({ received: true });

  try {
    const { shippingPostalCode, shippingCountry, ...payment } = event;
    const expected = await findPaymentOrder(payment.squareOrderId);
    // A merchant account can receive events for orders outside this storefront.
    if (!expected || !["pending", "paid"].includes(expected.status)) return NextResponse.json({ received: true });
    if (payment.paymentStatus === "COMPLETED") {
      await verifyCompletedOrder(getSquareServerConfigFromEnvironment(), expected, payment.squarePaymentId);
    }
    await createSupabaseCheckoutRepository().recordPaymentEvent(payment);
    if (payment.paymentStatus === "COMPLETED") {
      await reviewPaidOrder(payment.squareOrderId, shippingPostalCode, shippingCountry);
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ kind: "webhook_processing_failed" }, { status: 500 });
  }
}
