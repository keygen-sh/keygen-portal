import { APIError } from "@/types/api"
import { Meter } from "@/types/meters"

import { AttributeType } from "@/components/attribute/value"

export const meterAttributeTypeSchema: Record<
  keyof Omit<Meter["attributes"], "created" | "updated">,
  AttributeType
> = {
  consumptionStrategy: "enum",
  overageStrategy: "enum",
  limit: "number",
}

export function isMetersEntitlementMissing(error: Error | null): boolean {
  return (
    error instanceof APIError &&
    !!error.detail?.startsWith("must have an EE license")
  )
}
