import type { Metadata } from "next";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AccountCartSync } from "@/features/cart/ui/account-cart-sync";
import { isAuthenticationConfigured } from "@/auth";
import { getAccountSession } from "@/server/auth/account-session";

import "./globals.css";

const origin = process.env["SITE_URL"] || (process.env["VERCEL_PROJECT_PRODUCTION_URL"] ? "https://" + process.env["VERCEL_PROJECT_PRODUCTION_URL"] : "http://localhost:3000");
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  openGraph: { title: "Printaway", description: "Small-batch 3D prints and custom quotes in Ontario.", images: ["/images/keycap-fidget.webp"] },
  title: {
    default: "Printaway",
    template: "%s | Printaway",
  },
  description: "Shop small-batch 3D prints or request a custom quote. Local pickup in Waterloo, Markham and Toronto.",
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const account = await getAccountSession();
  return (
    <html lang="en">
      <body>
        <SiteHeader account={account} authenticationAvailable={isAuthenticationConfigured()} />
        <AccountCartSync accountId={account?.accountId ?? null} />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
