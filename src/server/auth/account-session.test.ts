import { expect, it, vi } from "vitest";
import { getServerSession } from "next-auth/next";
import { getAccountSession } from "./account-session";

vi.mock("next-auth/next", () => ({ getServerSession: vi.fn() }));
vi.mock("@/auth", () => ({ authOptions: {}, isAuthenticationConfigured: () => false }));

it("renders as a guest without calling NextAuth when preview credentials are absent", async () => {
  expect(await getAccountSession()).toBeNull();
  expect(getServerSession).not.toHaveBeenCalled();
});
