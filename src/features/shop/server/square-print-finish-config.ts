import "server-only";

import { z } from "zod";

const squarePrintFinishModifierIdsSchema = z.object({
  Glossy: z.string().min(1),
});

export type SquarePrintFinishModifierIds = z.infer<typeof squarePrintFinishModifierIdsSchema>;

export function getSquarePrintFinishModifierIds(
  environment: Partial<Record<"SQUARE_PRINT_FINISH_GLOSSY_MODIFIER_ID", string | undefined>>,
): SquarePrintFinishModifierIds {
  return squarePrintFinishModifierIdsSchema.parse({
    Glossy: environment.SQUARE_PRINT_FINISH_GLOSSY_MODIFIER_ID,
  });
}

export function getOptionalSquarePrintFinishModifierIdsFromEnvironment(): SquarePrintFinishModifierIds | null {
  const result = squarePrintFinishModifierIdsSchema.safeParse({
    Glossy: process.env["SQUARE_PRINT_FINISH_GLOSSY_MODIFIER_ID"],
  });
  return result.success ? result.data : null;
}

export function getSquarePrintFinishModifierIdsFromEnvironment(): SquarePrintFinishModifierIds {
  return getSquarePrintFinishModifierIds({
    SQUARE_PRINT_FINISH_GLOSSY_MODIFIER_ID: process.env["SQUARE_PRINT_FINISH_GLOSSY_MODIFIER_ID"],
  });
}
