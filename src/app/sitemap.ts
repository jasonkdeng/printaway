import type { MetadataRoute } from "next";
import { initialCatalogProducts } from "@/features/shop/domain/initial-catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env["SITE_URL"] || (process.env["VERCEL_PROJECT_PRODUCTION_URL"] ? "https://" + process.env["VERCEL_PROJECT_PRODUCTION_URL"] : null);
  if (!origin) return [];
  return ["/", "/about", "/shop", "/studio", "/materials", "/policies/shipping", "/policies/returns", "/policies/cancellation", "/privacy-policy",
    ...initialCatalogProducts.map(p => "/shop/" + p.slug)].map(path => ({ url: new URL(path, origin).href }));
}
