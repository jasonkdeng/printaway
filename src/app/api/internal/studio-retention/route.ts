import { NextRequest, NextResponse } from "next/server";
import { previewDataAllowed } from "@/server/config/deployment";

import { removeOrphanedAlerts } from "@/server/adapters/alert-outbox";
import { createSupabaseStudioRepositories } from "@/server/adapters/supabase-studio";
import { createSupabaseCheckoutRepository } from "@/server/adapters/supabase-checkout";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!process.env["CRON_SECRET"] || authorization !== `Bearer ${process.env["CRON_SECRET"]}`) {
    return new NextResponse(null, { status: 401 });
  }
  if (!previewDataAllowed()) return NextResponse.json({ kind: "retention_unavailable" }, { status: 503 });
  try {
    const repositories = createSupabaseStudioRepositories();
    const intentIds = await repositories.quoteRepository.findExpiredIntentIds(new Date());
    await repositories.referenceRepository.removeExpired(intentIds);
    await repositories.quoteRepository.removeExpired(intentIds);
    const checkoutOrdersRemoved = await createSupabaseCheckoutRepository().removeExpired(new Date());
    const alertReferencesRemoved = process.env["PRINTAWAY_GMAIL_ALERTS_ENABLED"] === "true"
      ? await removeOrphanedAlerts() : undefined;
    return NextResponse.json({ quoteRequestsRemoved: intentIds.length, checkoutOrdersRemoved, alertReferencesRemoved });
  } catch {
    return NextResponse.json({ kind: "provider_unavailable", operation: "retention" }, { status: 503 });
  }
}
