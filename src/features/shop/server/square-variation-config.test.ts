import { afterEach, expect, it, vi } from "vitest";
import { getOptionalSquareVariationIdsFromEnvironment, getSquareVariationIdsFromEnvironment, variationForColour } from "./square-variation-config";

afterEach(() => { vi.unstubAllEnvs(); });

const mapping = Object.fromEntries(["monitor-riser", "desk-tray", "coat-hanger", "keycap-fidget"].map(slug => [
  slug, { white: slug + "-w", black: slug + "-b", grey: slug + "-g" },
]));

it("selects the variation for the exact colour and rejects unknown choices", () => {
  vi.stubEnv("SQUARE_COLOUR_VARIATIONS_JSON", JSON.stringify(mapping));
  const ids = getSquareVariationIdsFromEnvironment();
  expect(variationForColour(ids, "desk-tray", "grey")).toBe("desk-tray-g");
  expect(variationForColour(ids, "desk-tray", "white")).toBe("desk-tray-w");
  expect(variationForColour(ids, "desk-tray", "red")).toBeNull();
});

it("does not pool duplicate IDs or use partial and malformed mappings", () => {
  for (const raw of ["invalid", "{}", JSON.stringify({ ...mapping, "desk-tray": mapping["coat-hanger"] })]) {
    vi.stubEnv("SQUARE_COLOUR_VARIATIONS_JSON", raw);
    expect(getOptionalSquareVariationIdsFromEnvironment()).toBeNull();
  }
});
