import { rowLinkage } from "@/demo/server"
import type { SeedContext } from "./context"
import { MOCK_ENTITLEMENTS } from "./universe"
import { MeterConsumptionStrategy, MeterOverageStrategy } from "@/types/meters"

const AUDIT_LOG_EXPORT = "AUDIT_LOG_EXPORT"
const OFFLINE_ACTIVATION = "OFFLINE_ACTIVATION"

interface MeterSeed {
  entitlement: string
  consumptionStrategy: MeterConsumptionStrategy
  overageStrategy: MeterOverageStrategy
  limit: number | null
  createdDaysAgo: number
}

const METERS: readonly MeterSeed[] = [
  {
    entitlement: MOCK_ENTITLEMENTS.ledgerExport.code,
    consumptionStrategy: MeterConsumptionStrategy.Increment,
    overageStrategy: MeterOverageStrategy.NoOverage,
    limit: null,
    createdDaysAgo: 164,
  },
  {
    entitlement: MOCK_ENTITLEMENTS.fraudAnalytics.code,
    consumptionStrategy: MeterConsumptionStrategy.Increment,
    overageStrategy: MeterOverageStrategy.NoOverage,
    limit: 5000,
    createdDaysAgo: 131,
  },
  {
    entitlement: AUDIT_LOG_EXPORT,
    consumptionStrategy: MeterConsumptionStrategy.Increment,
    overageStrategy: MeterOverageStrategy.AlwaysAllowOverage,
    limit: 250,
    createdDaysAgo: 97,
  },
  {
    entitlement: OFFLINE_ACTIVATION,
    consumptionStrategy: MeterConsumptionStrategy.Decrement,
    overageStrategy: MeterOverageStrategy.NoOverage,
    limit: 50,
    createdDaysAgo: 58,
  },
]

export function seedMockMeters(seed: SeedContext): void {
  if (seed.profile === "fresh") return

  const account = seed.accountRef()
  const entitlements = seed.rows("entitlements")

  for (const meter of METERS) {
    const entitlement = entitlements.find(
      (row) => row.attributes.code === meter.entitlement,
    )
    if (!entitlement) continue

    const created = seed.daysAgo(meter.createdDaysAgo, 4)

    seed.insert(
      "meters",
      {
        consumptionStrategy: meter.consumptionStrategy,
        overageStrategy: meter.overageStrategy,
        limit: meter.limit,
      },
      {
        account,
        environment: entitlement.refs.environment ?? null,
        entitlement: rowLinkage(entitlement),
      },
      {
        created,
        updated: seed.rng.chance(0.5) ? seed.later(created, 30) : created,
      },
    )
  }
}
