import { z } from "zod";

import { moneySchema, type Money } from "@/lib/currency/money";

export const printFinishOptionSchema = z.object({
  name: z.enum(["Standard", "Glossy"]),
  surcharge: moneySchema,
});

export type PrintFinishOption = z.infer<typeof printFinishOptionSchema>;

export const printFinishOptions: PrintFinishOption[] = [
  { name: "Standard", surcharge: { amountMinor: 0, currency: "CAD" } },
  { name: "Glossy", surcharge: { amountMinor: 200, currency: "CAD" } },
];

export const initialCatalogProductSchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(1),
  summary: z.string().min(1),
  material: z.enum(["PLA", "ABS"]),
  dimensionsMm: z.object({ length: z.number().positive(), width: z.number().positive(), height: z.number().positive() }),
  colours: z.array(z.enum(["white", "black", "grey"])).min(1),
  finishOptions: z.array(printFinishOptionSchema).min(1),
  limitations: z.array(z.string().min(1)).min(1),
  basePrice: moneySchema,
  availability: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("in_stock"), quantity: z.number().int().positive(), label: z.union([z.literal("In stock"), z.string().regex(/^Only [1-5] Left$/)]) }),
    z.object({ kind: z.literal("made_to_order"), label: z.literal("Made to order") }),
    z.object({ kind: z.literal("unavailable"), label: z.enum(["Sold out", "Check availability"]) }),
  ]),
  mediaStatus: z.literal("cad_preview"),
});

export type InitialCatalogProduct = z.infer<typeof initialCatalogProductSchema>;

export function canCheckoutFinish(finish: string): boolean {
  return finish === "Standard";
}

export function priceForPrintFinishOption(basePrice: Money, option: PrintFinishOption): Money {
  return {
    amountMinor: basePrice.amountMinor + option.surcharge.amountMinor,
    currency: basePrice.currency,
  };
}

export function priceForPrintFinish(product: InitialCatalogProduct, finish: string) {
  const option = product.finishOptions.find((candidate) => candidate.name === finish);
  if (!option) return null;
  return priceForPrintFinishOption(product.basePrice, option);
}

export const initialCatalogProducts = [
  {
    id: "monitor-riser",
    slug: "monitor-riser",
    name: "Monitor Riser",
    summary: "A snap-together riser designed to raise a monitor and leave 90 mm of usable clearance beneath it. It can also serve as a light-duty desktop platform.",
    material: "PLA",
    dimensionsMm: { length: 350, width: 250, height: 120 },
    colours: ["white", "black", "grey"],
    finishOptions: printFinishOptions.slice(0, 1),
    limitations: [
      "Prototype shown. Verify the printed assembly under load before placing equipment on it.",
      "Snap-together assembly requires no hardware or additional parts.",
      "Indoor use. Avoid high heat; see PLA material limits.",
    ],
    basePrice: { amountMinor: 1000, currency: "CAD" },
    availability: { kind: "unavailable", label: "Check availability" },
    mediaStatus: "cad_preview",
  },
  {
    id: "desk-tray",
    slug: "desk-tray",
    name: "Desk Tray",
    summary: "The sides taper outward above a low front lip. Reach into the lower tray without lifting the one above it.",
    material: "PLA",
    dimensionsMm: { length: 120, width: 180, height: 100 },
    colours: ["white", "black", "grey"],
    finishOptions: printFinishOptions.slice(0, 1),
    limitations: [
      "One tray per order. The stacked view shows two trays. Test the fit before loading.",
      "Not approved for food contact.",
      "Indoor use. Avoid high heat; see PLA material limits.",
    ],
    basePrice: { amountMinor: 300, currency: "CAD" },
    availability: { kind: "unavailable", label: "Check availability" },
    mediaStatus: "cad_preview",
  },
  {
    id: "coat-hanger",
    slug: "coat-hanger",
    name: "Coat Hanger",
    summary: "A folding closet-rail coat hanger with an integrated printed hinge. It folds without separate hardware and requires no assembly.",
    material: "ABS",
    dimensionsMm: { length: 400, width: 10, height: 150 },
    colours: ["white", "black", "grey"],
    finishOptions: printFinishOptions,
    limitations: [
      "Prototype shown. Hinge durability and load capacity have not been verified.",
      "Indoor use. Avoid high heat; see ABS material limits.",
    ],
    basePrice: { amountMinor: 100, currency: "CAD" },
    availability: { kind: "unavailable", label: "Check availability" },
    mediaStatus: "cad_preview",
  },
  {
    id: "keycap-fidget",
    slug: "keycap-fidget",
    name: "Keycap Fidget",
    summary: "A complete mechanical-switch fidget with removable keycaps, ready to use without additional components.",
    material: "PLA",
    dimensionsMm: { length: 100, width: 30, height: 30 },
    colours: ["white", "black", "grey"],
    finishOptions: printFinishOptions.slice(0, 1),
    limitations: [
      "Contains small parts. Choking hazard. Not for children under 3 years.",
      "Indoor use. Avoid high heat; see PLA material limits.",
    ],
    basePrice: { amountMinor: 250, currency: "CAD" },
    availability: { kind: "unavailable", label: "Check availability" },
    mediaStatus: "cad_preview",
  },
] as const satisfies readonly InitialCatalogProduct[];
