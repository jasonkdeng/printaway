import { describe, expect, it } from "vitest";

import { getSquarePrintFinishModifierIds } from "./square-print-finish-config";

describe("Square Print Finish modifier configuration", () => {
  it("accepts the Glossy modifier ID", () => {
    expect(getSquarePrintFinishModifierIds({
      SQUARE_PRINT_FINISH_GLOSSY_MODIFIER_ID: "glossy-modifier",
    })).toEqual({ Glossy: "glossy-modifier" });
  });

  it("rejects an incomplete modifier configuration", () => {
    expect(() => getSquarePrintFinishModifierIds({})).toThrow();
  });
});
