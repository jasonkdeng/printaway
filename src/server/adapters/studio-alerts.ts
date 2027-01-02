import "server-only";

import { previewDataAllowed } from "@/server/config/deployment";
import { createSupabaseAlertStore, processAlert } from "./alert-outbox";
import { businessMailbox, gmailAlertConfiguration, sendGmailAlert, type AlertKind, validAlertReference } from "./gmail-alerts";

export async function notifyStudio(kind: AlertKind, reference: string) {
  if (!previewDataAllowed()) return;
  if (!validAlertReference(reference)) {
    console.warn("Printaway alert has invalid reference", kind);
    return;
  }
  // Explicit Gmail mode is exclusive; never fall back to a different mailbox.
  if (process.env["PRINTAWAY_GMAIL_ALERTS_ENABLED"] === "true") {
    try {
      const store = createSupabaseAlertStore();
      const configuration = gmailAlertConfiguration();
      if (!configuration) {
        await store.enqueue(kind, reference);
        console.warn("Printaway Gmail credentials unavailable", kind);
        return;
      }
      const result = await processAlert(store, (k, r) => sendGmailAlert(configuration, k, r), kind, reference);
      if (result === "retry" || result === "needs_review") console.warn("Printaway Gmail alert requires follow-up", kind, result);
    } catch {
      console.error("Printaway Gmail alert could not be recorded", kind);
    }
    return;
  }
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
      body: JSON.stringify({ kind, reference, to: businessMailbox }),
    });
    if (!response.ok) throw new Error();
  } catch {
    console.error("Printaway alert delivery failed", kind);
  }
}
