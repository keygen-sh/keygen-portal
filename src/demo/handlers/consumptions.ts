import {
  MOCK_ACCOUNT,
  assertWritable,
  badRequest,
  baseRefs,
  bodyDataList,
  environmentRelationship,
  errors,
  fail,
  isRecord,
  isUuid,
  linkageOf,
  makeMockRow,
  nowIso,
  numberOrNull,
  paginateMock,
  registerMockSerializer,
  requireVisible,
  resource,
  mockRoute,
  rowLinkage,
  mockStore,
  toOne,
  typeMismatch,
  uuid,
  type MockContext,
  type MockResource,
  type MockResult,
  type MockRow,
} from "@/demo/server"
import { ConsumptionErrorCode } from "@/types/consumptions"
import { MeterOverageStrategy } from "@/types/meters"
import { dateRangeFilter } from "./event-logs"
import { consumedByLicense, metersForLicense } from "./meters"

const TYPE = "consumptions"
const DEFAULT_AMOUNT = 1
const MAX_AMOUNT = 2_147_483_647
const MAX_BATCH_SIZE = 100

interface RequestedConsumption {
  meterId: string
  amount: number
}

interface AcceptedConsumption {
  meter: MockRow
  amount: number
}

const consumptions = () => mockStore.table(TYPE)

export function serializeMockConsumption(
  ctx: MockContext,
  row: MockRow,
): MockResource {
  return resource(
    ctx,
    row,
    {
      amount: row.attributes.amount,
      created: row.created,
    },
    {
      environment: environmentRelationship(ctx, row.refs.environment),
      license: toOne(ctx, row.refs.license),
      entitlement: toOne(ctx, row.refs.entitlement),
      meter: toOne(ctx, row.refs.meter),
    },
  )
}

registerMockSerializer(TYPE, serializeMockConsumption)

function unprocessableEntity(
  detail: string,
  code: ConsumptionErrorCode,
  pointer: string,
): MockResult {
  return errors(422, {
    title: "Unprocessable entity",
    detail,
    code,
    source: { pointer },
  })
}

function readAmount(value: unknown, index: number): number {
  const pointer = `/data/${index}/attributes/amount`

  if (value === undefined) return DEFAULT_AMOUNT
  if (value === null) fail(badRequest("cannot be null", { pointer }))
  if (typeof value !== "number" || !Number.isInteger(value)) {
    fail(typeMismatch(pointer, value, "integer"))
  }

  return value
}

function requestedConsumptions(ctx: MockContext): RequestedConsumption[] {
  const list = bodyDataList(ctx)
  if (list.length < 1 || list.length > MAX_BATCH_SIZE) {
    fail(
      badRequest(`length must be between 1 and ${MAX_BATCH_SIZE} (inclusive)`, {
        pointer: "/data",
      }),
    )
  }

  const requested = list.map((entry, index) => {
    const attributes = isRecord(entry.attributes) ? entry.attributes : {}
    const relationships = isRecord(entry.relationships)
      ? entry.relationships
      : {}

    const meter = linkageOf(relationships.meter)
    if (!meter) {
      fail(
        badRequest("is missing", {
          pointer: `/data/${index}/relationships/meter`,
        }),
      )
    }
    if (!isUuid(meter.id)) {
      fail(
        badRequest("must be a valid UUID", {
          pointer: `/data/${index}/relationships/meter/data/id`,
        }),
      )
    }

    return { meterId: meter.id, amount: readAmount(attributes.amount, index) }
  })

  requested.forEach(({ amount }, index) => {
    if (amount < 1 || amount > MAX_AMOUNT) {
      fail(
        badRequest(`must be a number between 1 and ${MAX_AMOUNT}`, {
          pointer: `/data/${index}/attributes/amount`,
        }),
      )
    }
  })

  return requested
}

function enforcedLimit(meter: MockRow): number | null {
  const { overageStrategy, limit } = meter.attributes
  if (overageStrategy === MeterOverageStrategy.AlwaysAllowOverage) return null
  return numberOrNull(limit)
}

function requestedAmount(
  accepted: AcceptedConsumption[],
  meterId: string,
): number {
  return accepted
    .filter(({ meter }) => meter.id === meterId)
    .reduce((total, { amount }) => total + amount, 0)
}

mockRoute("GET", `${MOCK_ACCOUNT}/licenses/:licenseId/consumptions`, (ctx) => {
  const license = requireVisible(
    ctx,
    mockStore.table("licenses"),
    ctx.params.licenseId,
    "license",
  )
  ctx.resource = { type: "licenses", id: license.id }

  const meter = ctx.query.get("meter")
  const entitlement = ctx.query.get("entitlement")
  const withinDates = dateRangeFilter(ctx)

  const rows = consumptions().where(
    (row) =>
      row.refs.license?.id === license.id &&
      (!meter || row.refs.meter?.id === meter) &&
      (!entitlement || row.refs.entitlement?.id === entitlement) &&
      withinDates(row),
  )

  return {
    status: 200,
    body: paginateMock(ctx, rows, (row) => serializeMockConsumption(ctx, row)),
  }
})

mockRoute("POST", `${MOCK_ACCOUNT}/licenses/:licenseId/consumptions`, (ctx) => {
  const license = requireVisible(
    ctx,
    mockStore.table("licenses"),
    ctx.params.licenseId,
    "license",
  )
  assertWritable(ctx, license)
  ctx.resource = { type: "licenses", id: license.id }

  const requested = requestedConsumptions(ctx)
  const attached = new Map(
    metersForLicense(license).map((meter) => [meter.id, meter]),
  )

  const accepted = requested.map(({ meterId, amount }, index) => {
    const meter = attached.get(meterId)
    if (!meter) {
      fail(
        unprocessableEntity(
          `meter '${meterId}' is not attached to the license`,
          ConsumptionErrorCode.MeterNotFound,
          `/data/${index}/relationships/meter`,
        ),
      )
    }
    return { meter, amount }
  })

  accepted.forEach(({ meter }, index) => {
    const limit = enforcedLimit(meter)
    if (limit == null) return

    const consumed = consumedByLicense(license.id, meter.id)
    if (consumed + requestedAmount(accepted, meter.id) > limit) {
      fail(
        unprocessableEntity(
          `meter '${meter.id}' limit has been exceeded`,
          ConsumptionErrorCode.MeterLimitExceeded,
          `/data/${index}/attributes/amount`,
        ),
      )
    }
  })

  const created = nowIso()
  const rows = accepted.map(({ meter, amount }) =>
    consumptions().insert(
      makeMockRow(
        TYPE,
        uuid(),
        { amount },
        {
          ...baseRefs(ctx),
          environment: license.refs.environment ?? null,
          license: rowLinkage(license),
          entitlement: meter.refs.entitlement ?? null,
          meter: rowLinkage(meter),
        },
        created,
      ),
    ),
  )

  return {
    status: 202,
    body: { data: rows.map((row) => serializeMockConsumption(ctx, row)) },
  }
})
