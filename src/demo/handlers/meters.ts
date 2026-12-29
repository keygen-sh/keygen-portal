import {
  MOCK_ACCOUNT,
  assertWritable,
  badRequest,
  baseRefs,
  bodyAttributes,
  bodyData,
  bodyRelationship,
  destroyMock,
  diffMetadata,
  emitMockEvent,
  environmentRelationship,
  fail,
  isUuid,
  makeMockRow,
  notFound,
  numberOrNull,
  paginateMock,
  registerMockDestroyer,
  registerMockSerializer,
  rejectAttribute,
  rejectUnpermitted,
  relationshipError,
  requireVisible,
  resource,
  mockRoute,
  rowLinkage,
  scoped,
  mockStore,
  toOne,
  typeMismatch,
  unprocessable,
  uuid,
  visible,
  type MockContext,
  type MockResource,
  type MockRow,
} from "@/demo/server"
import { MeterConsumptionStrategy, MeterOverageStrategy } from "@/types/meters"
import { entitlementsForLicense } from "./entitlements"

const TYPE = "meters"
const LABEL = "meter"
const MAX_LIMIT = Number.MAX_SAFE_INTEGER
const PERMITTED_ATTRIBUTES: readonly string[] = [
  "consumptionStrategy",
  "overageStrategy",
  "limit",
]
const CONSUMPTION_STRATEGIES: readonly string[] = Object.values(
  MeterConsumptionStrategy,
)
const OVERAGE_STRATEGIES: readonly string[] =
  Object.values(MeterOverageStrategy)
const DEFAULT_ATTRIBUTES: Readonly<Record<string, unknown>> = {
  consumptionStrategy: MeterConsumptionStrategy.Increment,
  overageStrategy: MeterOverageStrategy.NoOverage,
  limit: null,
}

const meters = () => mockStore.table(TYPE)
const entitlements = () => mockStore.table("entitlements")
const consumptions = () => mockStore.table("consumptions")

export function serializeMockMeter(
  ctx: MockContext,
  row: MockRow,
): MockResource {
  return resource(
    ctx,
    row,
    {
      consumptionStrategy: row.attributes.consumptionStrategy,
      overageStrategy: row.attributes.overageStrategy,
      limit: row.attributes.limit ?? null,
      created: row.created,
      updated: row.updated,
    },
    {
      environment: environmentRelationship(ctx, row.refs.environment),
      entitlement: toOne(ctx, row.refs.entitlement),
    },
  )
}

registerMockSerializer(TYPE, serializeMockMeter)

registerMockDestroyer(TYPE, (ctx, row) => {
  meters().delete(row.id)
  emitMockEvent(ctx, "meter.deleted", { resource: row })
})

function readStrategy(attribute: string, value: unknown): string {
  const pointer = `/data/attributes/${attribute}`

  if (value === null) fail(badRequest("cannot be null", { pointer }))
  if (typeof value !== "string") fail(typeMismatch(pointer, value, "string"))

  return value
}

function readLimit(value: unknown): number | null {
  if (value === null) return null
  if (typeof value !== "number" || !Number.isInteger(value)) {
    fail(typeMismatch("/data/attributes/limit", value, "integer"))
  }

  return value
}

function readAttributes(ctx: MockContext): Record<string, unknown> {
  const attributes = bodyAttributes(ctx)
  rejectUnpermitted(attributes, PERMITTED_ATTRIBUTES)

  const changes: Record<string, unknown> = {}

  if ("consumptionStrategy" in attributes) {
    changes.consumptionStrategy = readStrategy(
      "consumptionStrategy",
      attributes.consumptionStrategy,
    )
  }
  if ("overageStrategy" in attributes) {
    changes.overageStrategy = readStrategy(
      "overageStrategy",
      attributes.overageStrategy,
    )
  }
  if ("limit" in attributes) changes.limit = readLimit(attributes.limit)

  return changes
}

function validateMeter(attributes: Record<string, unknown>): void {
  const { consumptionStrategy, overageStrategy } = attributes
  const limit = numberOrNull(attributes.limit)

  if (
    typeof consumptionStrategy !== "string" ||
    !CONSUMPTION_STRATEGIES.includes(consumptionStrategy)
  ) {
    rejectAttribute(
      "consumptionStrategy",
      "NOT_ALLOWED",
      "unsupported consumption strategy",
    )
  }
  if (
    typeof overageStrategy !== "string" ||
    !OVERAGE_STRATEGIES.includes(overageStrategy)
  ) {
    rejectAttribute(
      "overageStrategy",
      "NOT_ALLOWED",
      "unsupported overage strategy",
    )
  }
  if (limit != null && limit <= 0) {
    rejectAttribute("limit", "INVALID", "must be greater than 0")
  }
  if (limit != null && limit > MAX_LIMIT) {
    rejectAttribute(
      "limit",
      "INVALID",
      `must be less than or equal to ${MAX_LIMIT}`,
    )
  }
  if (
    limit == null &&
    attributes.consumptionStrategy === MeterConsumptionStrategy.Decrement
  ) {
    rejectAttribute("limit", "MISSING", "is required for a decrementing meter")
  }
}

function requireEntitlement(ctx: MockContext): MockRow {
  const { present, linkage } = bodyRelationship(ctx, "entitlement")
  if (!present) {
    fail(
      badRequest("is missing", { pointer: "/data/relationships/entitlement" }),
    )
  }
  if (!linkage) {
    fail(
      badRequest("is missing", {
        pointer: "/data/relationships/entitlement/data",
      }),
    )
  }
  if (!isUuid(linkage.id)) {
    fail(
      badRequest("must be a valid UUID", {
        pointer: "/data/relationships/entitlement/data/id",
      }),
    )
  }

  const entitlement = visible(ctx, entitlements(), linkage.id)
  if (!entitlement) {
    fail(
      unprocessable(
        relationshipError("entitlement", "NOT_FOUND", "must exist"),
      ),
    )
  }

  const taken = meters().find(
    (row) => row.refs.entitlement?.id === entitlement.id,
  )
  if (taken) {
    fail(
      unprocessable(
        relationshipError("entitlement", "TAKEN", "already exists"),
      ),
    )
  }

  return entitlement
}

mockRoute("GET", `${MOCK_ACCOUNT}/meters`, (ctx) => {
  const entitlement = ctx.query.get("entitlement")
  const rows = scoped(ctx, meters().all()).filter(
    (row) => !entitlement || row.refs.entitlement?.id === entitlement,
  )
  return {
    status: 200,
    body: paginateMock(ctx, rows, (row) => serializeMockMeter(ctx, row)),
  }
})

mockRoute("GET", `${MOCK_ACCOUNT}/meters/:id`, (ctx) => {
  const row = requireVisible(ctx, meters(), ctx.params.id, LABEL)
  ctx.resource = { type: TYPE, id: row.id }
  return { status: 200, body: { data: serializeMockMeter(ctx, row) } }
})

mockRoute("POST", `${MOCK_ACCOUNT}/meters`, (ctx) => {
  const changes = readAttributes(ctx)
  const entitlement = requireEntitlement(ctx)
  const attributes = { ...DEFAULT_ATTRIBUTES, ...changes }
  validateMeter(attributes)

  const row = makeMockRow(TYPE, uuid(), attributes, {
    ...baseRefs(ctx),
    entitlement: rowLinkage(entitlement),
  })
  meters().insert(row)
  ctx.resource = { type: TYPE, id: row.id }

  emitMockEvent(ctx, "meter.created", { resource: row })

  return { status: 201, body: { data: serializeMockMeter(ctx, row) } }
})

mockRoute("PATCH", `${MOCK_ACCOUNT}/meters/:id`, (ctx) => {
  const row = requireVisible(ctx, meters(), ctx.params.id, LABEL)
  assertWritable(ctx, row)
  ctx.resource = { type: TYPE, id: row.id }

  if ("relationships" in bodyData(ctx)) {
    fail(
      badRequest("unpermitted parameter", { pointer: "/data/relationships" }),
    )
  }

  const changes = readAttributes(ctx)
  validateMeter({ ...row.attributes, ...changes })

  const before = { ...row.attributes }
  const changed = Object.entries(changes).some(
    ([key, value]) => JSON.stringify(before[key]) !== JSON.stringify(value),
  )
  meters().patch(row.id, { attributes: changes }, { touch: changed })

  emitMockEvent(ctx, "meter.updated", {
    resource: row,
    metadata: diffMetadata(before, row.attributes),
  })

  return { status: 200, body: { data: serializeMockMeter(ctx, row) } }
})

mockRoute("DELETE", `${MOCK_ACCOUNT}/meters/:id`, (ctx) => {
  const row = requireVisible(ctx, meters(), ctx.params.id, LABEL)
  assertWritable(ctx, row)
  ctx.resource = { type: TYPE, id: row.id }

  destroyMock(ctx, TYPE, row.id)

  return { status: 204 }
})

export function metersForLicense(license: MockRow): MockRow[] {
  const entitlementIds = new Set(
    entitlementsForLicense(license).map((entitlement) => entitlement.id),
  )
  return meters().where((meter) =>
    entitlementIds.has(meter.refs.entitlement?.id ?? ""),
  )
}

export function consumedByLicense(licenseId: string, meterId: string): number {
  return consumptions()
    .where(
      (row) =>
        row.refs.license?.id === licenseId && row.refs.meter?.id === meterId,
    )
    .reduce(
      (total, row) => total + (numberOrNull(row.attributes.amount) ?? 0),
      0,
    )
}

function usageOf(
  license: MockRow,
  meter: MockRow,
): Record<string, number | null> {
  const consumed = consumedByLicense(license.id, meter.id)
  const limit = numberOrNull(meter.attributes.limit)
  const remaining = limit == null ? null : limit - consumed
  const decrements =
    meter.attributes.consumptionStrategy === MeterConsumptionStrategy.Decrement

  return { count: decrements ? remaining : consumed, consumed, remaining }
}

function serializeLicenseMeter(
  ctx: MockContext,
  license: MockRow,
  meter: MockRow,
): MockResource {
  return { ...serializeMockMeter(ctx, meter), meta: usageOf(license, meter) }
}

mockRoute("GET", `${MOCK_ACCOUNT}/licenses/:licenseId/meters`, (ctx) => {
  const license = requireVisible(
    ctx,
    mockStore.table("licenses"),
    ctx.params.licenseId,
    "license",
  )
  ctx.resource = { type: "licenses", id: license.id }
  return {
    status: 200,
    body: paginateMock(ctx, scoped(ctx, metersForLicense(license)), (row) =>
      serializeLicenseMeter(ctx, license, row),
    ),
  }
})

mockRoute("GET", `${MOCK_ACCOUNT}/licenses/:licenseId/meters/:id`, (ctx) => {
  const license = requireVisible(
    ctx,
    mockStore.table("licenses"),
    ctx.params.licenseId,
    "license",
  )
  ctx.resource = { type: "licenses", id: license.id }

  const meter = scoped(ctx, metersForLicense(license)).find(
    (candidate) => candidate.id === ctx.params.id,
  )
  if (!meter) fail(notFound(LABEL, ctx.params.id))

  return {
    status: 200,
    body: { data: serializeLicenseMeter(ctx, license, meter) },
  }
})
