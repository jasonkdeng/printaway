import "server-only";

type AlertKind = "quote_submitted" | "order_paid" | "shipping_review";

export async function notifyStudio(kind: AlertKind, reference: string) {
  const endpoint = process.env["PRINTAWAY_ALERT_URL"];
  const secret = process.env["PRINTAWAY_ALERT_TOKEN"];
  if (!endpoint || !secret || !endpoint.startsWith("https://")) {
    console.warn("Printaway alert destination unavailable", kind);
    return;
  }
  try {
    const response = await fetch(endpoint, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(3500),
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + secret,
        "Idempotency-Key": kind + "-" + reference },
      body: JSON.stringify({ kind, reference, to: "printawayinquiries@gmail.com" }),
    });
    if (!response.ok) throw new Error();
  } catch {
    console.error("Printaway alert delivery failed", kind);
  }
}
