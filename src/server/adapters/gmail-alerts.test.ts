import { describe, expect, it, vi } from "vitest";

import { sendGmailAlert, type GmailAlertConfiguration } from "./gmail-alerts";

const configuration: GmailAlertConfiguration = {
  clientId: "client-id",
  clientSecret: "secret",
  refreshToken: "refresh",
};

describe("dedicated Gmail delivery", () => {
  it("refreshes the credential and sends only an opaque reference to the business mailbox", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "access" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "message-id" }), { status: 200 }));
    await expect(sendGmailAlert(configuration, "quote_submitted", "PA-TEST", fetcher)).resolves.toBe("sent");
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://oauth2.googleapis.com/token");
    const tokenBody = new URLSearchParams(String(fetcher.mock.calls[0]?.[1]?.body));
    expect(tokenBody.get("grant_type")).toBe("refresh_token");
    expect(tokenBody.get("refresh_token")).toBe("refresh");
    expect(fetcher.mock.calls[1]?.[0]).toBe("https://gmail.googleapis.com/gmail/v1/users/printawayinquiries%40gmail.com/messages/send");
    const raw = JSON.parse(String(fetcher.mock.calls[1]?.[1]?.body)).raw as string;
    const message = Buffer.from(raw, "base64url").toString("utf8");
    expect(message).toContain("From: printawayinquiries@gmail.com\r\nTo: printawayinquiries@gmail.com");
    expect(message).toContain("PA-TEST");
    expect(message).not.toContain("refresh");
  });

  it("never attempts to send when OAuth refresh fails", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 401 }));
    await expect(sendGmailAlert(configuration, "order_paid", "REF-1", fetcher)).resolves.toBe("retry");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("does not blindly retry if a send may have been accepted", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "access" }), { status: 200 }))
      .mockRejectedValueOnce(new Error("connection lost"));
    await expect(sendGmailAlert(configuration, "order_paid", "REF-1", fetcher)).resolves.toBe("needs_review");
  });

  it("rejects reference values that can inject mail headers", async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(sendGmailAlert(configuration, "order_paid", "REF\r\nBcc:other@example.com", fetcher)).resolves.toBe("needs_review");
    expect(fetcher).not.toHaveBeenCalled();
  });
});
