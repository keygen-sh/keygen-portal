import config from "@/keygen/config"
import client from "@/keygen/client"

import { ConsumptionListResponse } from "@/types/consumptions"

import * as Schemas from "@/schemas"

config.validate()

interface CreateConsumptionsProps {
  licenseId: string
  values: Schemas.Consumptions.CreateValues[]
}

export default async function createConsumptions({
  licenseId,
  values,
}: CreateConsumptionsProps): Promise<ConsumptionListResponse> {
  const body = {
    data: values.map(({ meterId, amount }) => ({
      type: "consumptions",
      attributes: { amount },
      relationships: {
        meter: {
          data: { type: "meters", id: meterId },
        },
      },
    })),
  }

  const result = (await client.request(
    `/accounts/${config.id}/licenses/${licenseId}/consumptions`,
    {
      method: "POST",
      body: JSON.stringify(body),
    },
  )) as ConsumptionListResponse

  return result
}
