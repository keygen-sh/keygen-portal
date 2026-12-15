import config from "@/keygen/config"
import client from "@/keygen/client"

import * as Schemas from "@/schemas"
import { compact } from "@/lib/compact"
import { MeterResponse } from "@/types/meters"

config.validate()

interface CreateProps {
  values: Schemas.Meters.CreateValues
}

export default async function create({
  values,
}: CreateProps): Promise<MeterResponse> {
  const { entitlementId, ...attributes } = values

  const body = {
    data: {
      type: "meters",
      attributes: compact(attributes),
      relationships: {
        entitlement: {
          data: { type: "entitlements", id: entitlementId },
        },
      },
    },
  }

  const result = (await client.request(`/accounts/${config.id}/meters`, {
    method: "POST",
    body: JSON.stringify(body),
  })) as MeterResponse

  return result
}
