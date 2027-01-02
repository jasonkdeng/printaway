import "server-only";

import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import { getSupabaseAdminConfigFromEnvironment } from "@/server/config/supabase";
import { alertKinds, type AlertKind, type DeliveryResult, validAlertReference } from "./gmail-alerts";

export type AlertStore = {
  enqueue(kind: AlertKind, reference: string): Promise<void>;
  claim(kind: AlertKind, reference: string): Promise<boolean>;
  finish(kind: AlertKind, reference: string, result: DeliveryResult): Promise<void>;
  pending(): Promise<{ kind: AlertKind; reference: string }[]>;
};

type Deliver = (kind: AlertKind, reference: string) => Promise<DeliveryResult>;

export async function processAlert(store: AlertStore, deliver: Deliver, kind: AlertKind, reference: string) {
  if (!validAlertReference(reference)) throw new Error("invalid_alert_reference");
  await store.enqueue(kind, reference);
  if (!(await store.claim(kind, reference))) return "already_claimed" as const;
  let result: DeliveryResult;
  try {
    result = await deliver(kind, reference);
  } catch {
    result = "needs_review";
  }
  // If this write fails, the row stays 'sending' and is deliberately not
  // re-claimed. An operator can reconcile the uncertain attempt first.
  await store.finish(kind, reference, result);
  return result;
}

export function createSupabaseAlertStore(): AlertStore {
  const config = getSupabaseAdminConfigFromEnvironment();
  const supabase = createClient(config.SUPABASE_URL, config.SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return {
    async enqueue(kind, reference) {
      const { error } = await supabase.from("printaway_alert_outbox")
        .upsert({ kind, reference }, { onConflict: "kind,reference", ignoreDuplicates: true });
      if (error) throw new Error("alert_enqueue_failed");
    },
    async claim(kind, reference) {
      const { data, error } = await supabase.from("printaway_alert_outbox")
        .update({ status: "sending", claimed_at: new Date().toISOString() })
        .eq("kind", kind).eq("reference", reference).eq("status", "pending")
        .select("reference");
      if (error) throw new Error("alert_claim_failed");
      return data?.length === 1;
    },
    async finish(kind, reference, result) {
      const { data, error } = await supabase.from("printaway_alert_outbox")
        .update({ status: result === "retry" ? "pending" : result, updated_at: new Date().toISOString() })
        .eq("kind", kind).eq("reference", reference).eq("status", "sending")
        .select("reference");
      if (error || data?.length !== 1) throw new Error("alert_finish_failed");
    },
    async pending() {
      const { data, error } = await supabase.from("printaway_alert_outbox")
        .select("kind,reference").eq("status", "pending").order("created_at").limit(10);
      if (error) throw new Error("alert_list_failed");
      return z.array(z.object({ kind: z.enum(alertKinds), reference: z.string().refine(validAlertReference) })).parse(data);
    },
  };
}

export async function removeOrphanedAlerts(): Promise<number> {
  const config = getSupabaseAdminConfigFromEnvironment();
  const supabase = createClient(config.SUPABASE_URL, config.SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await supabase.rpc("remove_orphaned_printaway_alerts");
  if (error) throw new Error("alert_retention_failed");
  return z.number().int().nonnegative().parse(data);
}
