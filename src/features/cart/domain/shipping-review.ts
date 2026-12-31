import { checkoutFulfillmentSchema } from "./checkout";

export function shippingReview(expected: unknown, received: unknown, country: unknown) {
  const parse = (postalCode: unknown) => checkoutFulfillmentSchema.safeParse({ kind: "shipping", postalCode });
  const cart = parse(expected);
  const payment = parse(received);
  if (country !== "CA" || !cart.success || !payment.success ||
    cart.data.kind !== "shipping" || payment.data.kind !== "shipping" ||
    cart.data.postalCode !== payment.data.postalCode) return "hold";
  return "matched";
}
