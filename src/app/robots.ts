import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const origin = process.env["SITE_URL"] || (process.env["VERCEL_PROJECT_PRODUCTION_URL"] ? "https://" + process.env["VERCEL_PROJECT_PRODUCTION_URL"] : null);
  if (!origin || process.env["VERCEL_ENV"] === "preview") return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", disallow: ["/api/", "/cart", "/checkout/"] }, sitemap: new URL("/sitemap.xml", origin).href };
}
