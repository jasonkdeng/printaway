import "server-only";

import { z } from "zod";

export const businessMailbox = "printawayinquiries@gmail.com";
export const alertKinds = ["quote_submitted", "order_paid", "shipping_review"] as const;
export type AlertKind = (typeof alertKinds)[number];
export type GmailAlertConfiguration = { clientId: string; clientSecret: string; refreshToken: string };
export type DeliveryResult = "sent" | "retry" | "needs_review";

const subjects: Record<AlertKind, string> = {
  quote_submitted: "New Studio quote",
  order_paid: "Paid Shop order",
  shipping_review: "Shop order: shipping address review",
};

export function gmailAlertConfiguration(environment: Record<string, string | undefined> = process.env): GmailAlertConfiguration | null {
  if (environment["PRINTAWAY_GMAIL_ALERTS_ENABLED"] !== "true") return null;
  const clientId = environment["PRINTAWAY_GMAIL_CLIENT_ID"];
  const clientSecret = environment["PRINTAWAY_GMAIL_CLIENT_SECRET"];
  const refreshToken = environment["PRINTAWAY_GMAIL_REFRESH_TOKEN"];
  return clientId && clientSecret && refreshToken ? { clientId, clientSecret, refreshToken } : null;
}

export function validAlertReference(reference: string): boolean {
  return /^[A-Za-z0-9_-]{1,100}$/.test(reference);
}

/** Use the specific mailbox URL, not "me"; a personal Gmail credential must not send the alerts. */
export async function sendGmailAlert(
  configuration: GmailAlertConfiguration,
  kind: AlertKind,
  reference: string,
  fetcher: typeof fetch = fetch,
): Promise<DeliveryResult> {
  if (!validAlertReference(reference)) return "needs_review";
  let accessToken: string;
  try {
    const response = await fetcher("https://oauth2.googleapis.com/token", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
      body: new URLSearchParams({
        client_id: configuration.clientId,
        client_secret: configuration.clientSecret,
        refresh_token: configuration.refreshToken,
        grant_type: "refresh_token",
      }),
    });
    if (!response.ok) return "retry";
    accessToken = z.object({ access_token: z.string().min(1) }).parse(await response.json()).access_token;
  } catch {
    return "retry"; // No message-send request has been attempted.
  }
  const message = [
    `From: ${businessMailbox}`,
    `To: ${businessMailbox}`,
    `Subject: Printaway | ${subjects[kind]}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "",
    `Reference: ${reference}`,
    "Review the corresponding Printaway order or quote record.",
  ].join("\r\n");
  try {
    const response = await fetcher(`https://gmail.googleapis.com/gmail/v1/users/${encodeURIComponent(businessMailbox)}/messages/send`, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(7500),
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ raw: Buffer.from(message, "utf8").toString("base64url") }),
    });
    if (response.ok) return "sent";
    // An explicit client/auth/rate-limit rejection is safe to try later. A timeout,
    // server error or lost response might mean Gmail already accepted the message.
    return [400, 401, 403, 404, 429].includes(response.status) ? "retry" : "needs_review";
  } catch {
    return "needs_review";
  }
}
