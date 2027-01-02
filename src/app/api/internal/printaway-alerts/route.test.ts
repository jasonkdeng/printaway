import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ pending: vi.fn(), process: vi.fn() }));
vi.mock("@/server/adapters/alert-outbox", () => ({
  createSupabaseAlertStore: () => ({ pending: mocks.pending }),
  processAlert: mocks.process,
}));

import { GET } from "./route";
const url = "https://preview.example/api/internal/printaway-alerts";

describe("Printaway alert retry endpoint", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("CRON_SECRET", "scheduled-secret");
    vi.stubEnv("PRINTAWAY_GMAIL_ALERTS_ENABLED", "true");
    vi.stubEnv("PRINTAWAY_GMAIL_CLIENT_ID", "client");
    vi.stubEnv("PRINTAWAY_GMAIL_CLIENT_SECRET", "secret");
    vi.stubEnv("PRINTAWAY_GMAIL_REFRESH_TOKEN", "refresh");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("rejects unauthenticated access without querying the outbox", async () => {
    const response = await GET(new NextRequest(url));
    expect(response.status).toBe(401);
    expect(mocks.pending).not.toHaveBeenCalled();
  });

  it("does not send if business Gmail mode is disabled", async () => {
    vi.stubEnv("PRINTAWAY_GMAIL_ALERTS_ENABLED", "false");
    const response = await GET(new NextRequest(url, { headers: { authorization: "Bearer scheduled-secret" } }));
    expect(response.status).toBe(503);
    expect(mocks.pending).not.toHaveBeenCalled();
  });

  it("processes only pending alert references and returns counts", async () => {
    mocks.pending.mockResolvedValue([{ kind: "quote_submitted", reference: "PA-TEST" }]);
    mocks.process.mockResolvedValue("sent");
    const response = await GET(new NextRequest(url, { headers: { authorization: "Bearer scheduled-secret" } }));
    expect(response.status).toBe(200);
    expect(mocks.process).toHaveBeenCalledWith(expect.any(Object), expect.any(Function), "quote_submitted", "PA-TEST");
    await expect(response.json()).resolves.toEqual({ results: { sent: 1 } });
  });
});
