import "server-only";

import { z } from "zod";

const colourIds = z.object({
  black: z.string().trim().min(1),
  white: z.string().trim().min(1),
  grey: z.string().trim().min(1),
});

const squareVariationIdsSchema = z.object({
  "monitor-riser": colourIds,
  "desk-tray": colourIds,
  "coat-hanger": colourIds,
  "keycap-fidget": colourIds,
}).refine(mapping => {
  const ids = Object.values(mapping).flatMap(row => Object.values(row));
  return new Set(ids).size === ids.length;
}, "Each product and colour requires a distinct variation.");

export type SquareVariationIds = z.infer<typeof squareVariationIdsSchema>;

export function getSquareVariationIdsFromEnvironment(): SquareVariationIds {
  const raw = process.env["SQUARE_COLOUR_VARIATIONS_JSON"];
  return squareVariationIdsSchema.parse(JSON.parse(raw ?? "null"));
}

export function getOptionalSquareVariationIdsFromEnvironment(): SquareVariationIds | null {
  try {
    return getSquareVariationIdsFromEnvironment();
  } catch {
    return null;
  }
}

export function variationForColour(mapping: SquareVariationIds, product: string, colour: string) {
  if (!Object.hasOwn(mapping, product) || !["black", "white", "grey"].includes(colour)) return null;
  return mapping[product as keyof SquareVariationIds][colour as keyof z.infer<typeof colourIds>];
}
