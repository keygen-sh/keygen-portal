import { APIResponse, Resource, Relationship, Linkage } from "@/types/api"

export enum ConsumptionErrorCode {
  MeterNotFound = "METER_NOT_FOUND",
  MeterLimitExceeded = "METER_LIMIT_EXCEEDED",
  MeterContention = "METER_CONTENTION",
}

export type ConsumptionAttributes = {
  amount: number
  created: string
}

export type ConsumptionRelationships = {
  account: Relationship<Linkage<"accounts">>
  environment: Relationship<Linkage<"environments"> | null>
  license: Relationship<Linkage<"licenses">>
  entitlement: Relationship<Linkage<"entitlements">>
  meter: Relationship<Linkage<"meters">>
}

export type Consumption = Resource<
  "consumptions",
  ConsumptionAttributes,
  ConsumptionRelationships
>

export type ConsumptionListResponse = APIResponse<Consumption[]>

export const ConsumptionFormFieldDescriptions: Readonly<
  Record<"meterId" | "amount", string>
> = {
  meterId:
    "The meter to record the consumption against, from the meters the license is entitled to.",
  amount: "The amount to consume from the meter, between 1 and 2147483647.",
} as const
