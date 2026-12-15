import { numberOrNull, rowLinkage, text } from "@/demo/server"
import type { MockRow } from "@/demo/server/types"
import { DAY, iso, millis } from "@/demo/server/time"
import type { SeedContext } from "./context"
import { MOCK_HERO_LICENSE } from "./universe"
import { MeterOverageStrategy } from "@/types/meters"

const WINDOW_DAYS = 30
const TARGET_CONSUMPTIONS = 120
const MIN_CONSUMPTIONS_PER_METER = 4
const MAX_CONSUMPTIONS_PER_METER = 8
const MIN_UNLIMITED_USAGE = 40
const MAX_UNLIMITED_USAGE = 480
const MIN_USAGE_FRACTION = 0.12
const MAX_USAGE_FRACTION = 0.64
const MIN_NEAR_LIMIT_FRACTION = 0.88
const MAX_NEAR_LIMIT_FRACTION = 0.96

interface Attachment {
  meter: MockRow
  since: string
}

interface State {
  seed: SeedContext
  meters: MockRow[]
  policyEntitlements: MockRow[]
  licenseEntitlements: MockRow[]
  nearLimitMeterIds: Set<string>
  total: number
}

function latest(...values: string[]): string {
  return values.reduce((a, b) => (a > b ? a : b))
}

function isConsuming(seed: SeedContext, license: MockRow): boolean {
  if (license.attributes.suspended === true) return false
  const expiry = millis(text(license.attributes.expiry))
  return expiry == null || expiry > seed.now
}

function attachmentsFor(state: State, license: MockRow): Attachment[] {
  const policyId = license.refs.policy?.id
  const joins = [
    ...state.policyEntitlements.filter(
      (join) => policyId != null && join.refs.policy?.id === policyId,
    ),
    ...state.licenseEntitlements.filter(
      (join) => join.refs.license?.id === license.id,
    ),
  ]

  return joins.flatMap((join) => {
    const entitlementId = join.refs.entitlement?.id
    if (!entitlementId) return []

    const meter = state.meters.find(
      (candidate) => candidate.refs.entitlement?.id === entitlementId,
    )
    if (!meter) return []

    const since = latest(license.created, meter.created, join.created)
    return [{ meter, since }]
  })
}

function usageFor(state: State, meter: MockRow): number {
  const { rng } = state.seed
  const { overageStrategy } = meter.attributes
  const limit = numberOrNull(meter.attributes.limit)
  if (limit == null) return rng.int(MIN_UNLIMITED_USAGE, MAX_UNLIMITED_USAGE)

  const enforced = overageStrategy !== MeterOverageStrategy.AlwaysAllowOverage
  const nearLimit = enforced && !state.nearLimitMeterIds.has(meter.id)
  if (nearLimit) state.nearLimitMeterIds.add(meter.id)

  const fraction = nearLimit
    ? rng.float(MIN_NEAR_LIMIT_FRACTION, MAX_NEAR_LIMIT_FRACTION)
    : rng.float(MIN_USAGE_FRACTION, MAX_USAGE_FRACTION)

  return Math.max(1, Math.round(limit * fraction))
}

function splitUsage(seed: SeedContext, usage: number, parts: number): number[] {
  const amounts: number[] = []
  let remaining = usage

  for (let left = Math.min(parts, usage); left > 1; left--) {
    const share = Math.round((remaining / left) * seed.rng.float(0.5, 1.5))
    const amount = Math.min(Math.max(1, share), remaining - (left - 1))
    amounts.push(amount)
    remaining -= amount
  }

  return seed.rng.shuffle([...amounts, remaining])
}

function seedUsage(
  state: State,
  license: MockRow,
  { meter, since }: Attachment,
): void {
  const { seed } = state
  const present = iso(seed.now)
  const windowStart = latest(since, iso(seed.now - WINDOW_DAYS * DAY))
  const amounts = splitUsage(
    seed,
    usageFor(state, meter),
    seed.rng.int(MIN_CONSUMPTIONS_PER_METER, MAX_CONSUMPTIONS_PER_METER),
  )

  for (const amount of amounts) {
    seed.insert(
      "consumptions",
      { amount },
      {
        account: seed.accountRef(),
        environment: license.refs.environment ?? null,
        license: rowLinkage(license),
        entitlement: meter.refs.entitlement ?? null,
        meter: rowLinkage(meter),
      },
      { created: seed.between(windowStart, present) },
    )
  }

  state.total += amounts.length
}

export function seedMockConsumptions(seed: SeedContext): void {
  if (seed.profile === "fresh") return

  const meters = seed.rows("meters")
  if (meters.length === 0) return

  const state: State = {
    seed,
    meters,
    policyEntitlements: seed.rows("policy-entitlements"),
    licenseEntitlements: seed.rows("license-entitlements"),
    nearLimitMeterIds: new Set<string>(),
    total: 0,
  }

  const licenses = seed
    .rows("licenses")
    .filter((license) => isConsuming(seed, license))
  const hero = licenses.filter((license) => license.id === MOCK_HERO_LICENSE.id)
  const others = licenses.filter(
    (license) => license.id !== MOCK_HERO_LICENSE.id,
  )

  for (const license of [...hero, ...seed.rng.shuffle(others)]) {
    if (state.total >= TARGET_CONSUMPTIONS) break

    for (const attachment of attachmentsFor(state, license)) {
      seedUsage(state, license, attachment)
    }
  }
}
