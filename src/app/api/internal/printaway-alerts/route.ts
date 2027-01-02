import { NextRequest, NextResponse } from "next/server";
import { previewDataAllowed } from "@/server/config/deployment";

import { createSupabaseAlertStore, processAlert } from "@/server/adapters/alert-outbox";
import { gmailAlertConfiguration, sendGmailAlert } from "@/server/adapters/gmail-alerts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = process.env["CRON_SECRET"];
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse(null, { status: 401 });
  }
  const configuration = gmailAlertConfiguration();
  if (!configuration) return NextResponse.json({ kind: "alerts_unavailable" }, { status: 503 });
  if (!previewDataAllowed()) return NextResponse.json({ kind: "alerts_unavailable" }, { status: 503 });
  try {
    const store = createSupabaseAlertStore();
    const results: Record<string, number> = {};
    const start = Date.now();
    for (const { kind, reference } of await store.pending()) {
      if (Date.now() - start > 40_000) break;
      const result = await processAlert(store, (k, r) => sendGmailAlert(configuration, k, r), kind, reference);
      results[result] = (results[result] ?? 0) + 1;
    }
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ kind: "alerts_unavailable" }, { status: 503 });
  }
}
