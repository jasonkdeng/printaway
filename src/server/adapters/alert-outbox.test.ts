import { describe, expect, it, vi } from "vitest";
import { processAlert, type AlertStore } from "./alert-outbox";

function memoryStore(): AlertStore {
  let state: "pending" | "sending" | "sent" | "needs_review" | undefined;
  return {
    async enqueue() { state ??= "pending"; },
    async claim() {
      if (state !== "pending") return false;
      state = "sending";
      return true;
    },
    async finish(_kind, _reference, result) { state = result === "retry" ? "pending" : result; },
    async pending() { return state === "pending" ? [{ kind: "order_paid", reference: "REF" }] : []; },
  };
}

describe("alert delivery", () => {
  it("claims an alert at most once across simultaneous attempts", async () => {
    const store = memoryStore();
    const deliver = vi.fn(async () => "sent" as const);
    await Promise.all([
      processAlert(store, deliver, "order_paid", "REF"),
      processAlert(store, deliver, "order_paid", "REF"),
    ]);
    await processAlert(store, deliver, "order_paid", "REF");
    expect(deliver).toHaveBeenCalledTimes(1);
  });

  it("keeps a definite pre-send failure pending for a later retry", async () => {
    const store = memoryStore();
    const deliver = vi.fn().mockResolvedValueOnce("retry").mockResolvedValueOnce("sent");
    await processAlert(store, deliver, "order_paid", "REF");
    expect(await store.pending()).toHaveLength(1);
    await processAlert(store, deliver, "order_paid", "REF");
    expect(await store.pending()).toHaveLength(0);
    expect(deliver).toHaveBeenCalledTimes(2);
  });

  it("never automatically retries an uncertain send", async () => {
    const store = memoryStore();
    const deliver = vi.fn(async () => "needs_review" as const);
    await processAlert(store, deliver, "order_paid", "REF");
    await processAlert(store, deliver, "order_paid", "REF");
    expect(await store.pending()).toHaveLength(0);
    expect(deliver).toHaveBeenCalledTimes(1);
  });
});
