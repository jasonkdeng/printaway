import { describe, expect, it } from "vitest";

import { studioConfigurationSchema, configurationFromDraft, validateStudioCapabilities, type StudioCapabilities } from "./studio-configuration";

const capabilities: StudioCapabilities = {
  materials: [{
    name: "PLA",
    description: "Approved test content.",
    properties: "Approved test property.",
    uses: "Approved test use.",
    limitations: "Approved test limitation.",
    colours: ["Black"],
    finishes: ["Default"],
  }],
  buildVolumeMm: { length: 100, width: 80, height: 60 },
};

function configuration() {
  return configurationFromDraft({
    description: "  A test bracket.  ",
    references: [],
    material: "PLA",
    dimensions: { lengthMm: "80", widthMm: "60", heightMm: "40" },
    finish: "Default",
    quantity: "2",
  })!;
}

describe("Studio configuration", () => {
  it("normalizes a complete draft into typed values", () => {
    expect(configuration()).toMatchObject({
      description: "A test bracket.",
      dimensionsMm: { length: 80, width: 60, height: 40 },
      quantity: 2,
    });
  });

  it("accepts a build-volume fit through a rotated orientation", () => {
    const value = { ...configuration(), dimensionsMm: { length: 60, width: 100, height: 80 } };
    expect(validateStudioCapabilities(value, capabilities)).toEqual([]);
  });

  it("returns stable incompatibility and volume issues", () => {
    expect(validateStudioCapabilities({ ...configuration(), finish: "Glossy" }, capabilities)).toMatchObject([
      { code: "incompatible_finish", field: "finish" },
    ]);
    expect(validateStudioCapabilities({ ...configuration(), dimensionsMm: { length: 101, width: 81, height: 61 } }, capabilities)).toMatchObject([
      { code: "outside_build_volume", field: "dimensions" },
    ]);
  });

  it("does not make a claim while capabilities are unconfigured", () => {
    expect(validateStudioCapabilities(configuration(), null)).toEqual([]);
  });
});

it("keeps same-name references distinct and rejects duplicate IDs and paths", () => {
  const file = { fileName: "fixture.step", byteLength: 123, id: crypto.randomUUID() };
  const parse = (id: string) => studioConfigurationSchema.safeParse({
    ...configuration(), references: [file, { ...file, id }],
  }).success;
  expect(parse(crypto.randomUUID())).toBe(true);
  expect(parse(file.id)).toBe(false);
  expect(parse("../fixture.step")).toBe(false);
});
