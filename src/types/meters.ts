import { APIResponse, Resource, Relationship, Linkage } from "@/types/api"
import { Writable } from "@/types/utility"

export enum MeterMode {
  View = "view",
  Edit = "edit",
  Create = "create",
}

export enum MeterView {
  List = "list",
  Details = "details",
}

export enum MeterConsumptionStrategy {
  Increment = "INCREMENT",
  Decrement = "DECREMENT",
}

export enum MeterOverageStrategy {
  NoOverage = "NO_OVERAGE",
  AlwaysAllowOverage = "ALWAYS_ALLOW_OVERAGE",
}

export type MeterAttributes = {
  consumptionStrategy: MeterConsumptionStrategy
  overageStrategy: MeterOverageStrategy
  limit: number | null
  created: string
  updated: string
}

export type MeterRelationships = {
  account: Relationship<Linkage<"accounts">>
  environment: Relationship<Linkage<"environments"> | null>
  entitlement: Relationship<Linkage<"entitlements">>
}

export type Meter = Resource<"meters", MeterAttributes, MeterRelationships>

export type MeterUsage = {
  count: number
  consumed: number
  remaining: number | null
}

export type LicenseMeter = Meter & { meta: MeterUsage }

export type MeterResponse = APIResponse<Meter>
export type MeterListResponse = APIResponse<Meter[]>
export type LicenseMeterListResponse = APIResponse<LicenseMeter[]>

export const MeterAttributeDescriptions: Readonly<
  Record<keyof Writable<MeterAttributes>, string>
> = {
  consumptionStrategy:
    "The strategy used for counting a license's usage of the meter, i.e. up from zero or down from the limit.",
  overageStrategy:
    "The strategy used when a consumption would exceed the meter's limit.",
  limit: "The maximum amount a license can consume from the meter.",
} as const

export const MeterFormFieldDescriptions: Readonly<
  typeof MeterAttributeDescriptions & { entitlementId: string }
> = {
  ...MeterAttributeDescriptions,
  limit:
    "The maximum amount a license can consume from the meter, which is required for a decrementing meter.",
  entitlementId: "The entitlement that the meter measures usage of.",
}

export const MeterCreateFormFieldDescriptions: typeof MeterFormFieldDescriptions =
  {
    ...MeterFormFieldDescriptions,
    entitlementId:
      "The entitlement that the meter measures usage of, which must not already have a meter and cannot be changed later.",
  }

export const MeterEditFormFieldDescriptions: typeof MeterFormFieldDescriptions =
  {
    ...MeterFormFieldDescriptions,
  }

export const MeterConsumptionStrategyDescriptions: Readonly<
  Record<MeterConsumptionStrategy, string>
> = {
  [MeterConsumptionStrategy.Increment]:
    "Usage counts up from zero as the license consumes from the meter.",
  [MeterConsumptionStrategy.Decrement]:
    "Usage counts down from the limit as the license consumes from the meter, so a limit is required.",
} as const

export const MeterConsumptionStrategyLabels: Readonly<
  Record<MeterConsumptionStrategy, string>
> = {
  [MeterConsumptionStrategy.Increment]: "Increment",
  [MeterConsumptionStrategy.Decrement]: "Decrement",
} as const

export const MeterConsumptionStrategyVariants: Readonly<
  Record<
    MeterConsumptionStrategy,
    "default" | "secondary" | "destructive" | "outline" | "disabled"
  >
> = {
  [MeterConsumptionStrategy.Increment]: "secondary",
  [MeterConsumptionStrategy.Decrement]: "secondary",
} as const

export const MeterOverageStrategyDescriptions: Readonly<
  Record<MeterOverageStrategy, string>
> = {
  [MeterOverageStrategy.NoOverage]:
    "A consumption that would exceed the limit is rejected.",
  [MeterOverageStrategy.AlwaysAllowOverage]:
    "Consumptions are accepted even after the limit has been exceeded.",
} as const

export const MeterOverageStrategyLabels: Readonly<
  Record<MeterOverageStrategy, string>
> = {
  [MeterOverageStrategy.NoOverage]: "No overage",
  [MeterOverageStrategy.AlwaysAllowOverage]: "Always allow overage",
} as const

export const MeterOverageStrategyVariants: Readonly<
  Record<
    MeterOverageStrategy,
    "default" | "secondary" | "destructive" | "outline" | "disabled"
  >
> = {
  [MeterOverageStrategy.NoOverage]: "secondary",
  [MeterOverageStrategy.AlwaysAllowOverage]: "secondary",
} as const

export type MeterFilters = {
  entitlement?: string
}
