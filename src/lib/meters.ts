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
