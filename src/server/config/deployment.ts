import "server-only";

/** Vercel previews may browse the catalog but must never access live customer workflows. */
export function previewDataAllowed(environment: Record<string, string | undefined> = process.env): boolean {
  return environment["VERCEL_ENV"] !== "preview" || environment["PRINTAWAY_PREVIEW_ISOLATED"] === "true";
}
