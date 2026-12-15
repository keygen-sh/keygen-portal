import config from "@/keygen/config"
import client from "@/keygen/client"

import * as Schemas from "@/schemas"
import { MeterResponse } from "@/types/meters"

config.validate()

interface UpdateProps {
  id: string
  values: Schemas.Meters.UpdateValues
}

export default async function update({
  id,
  values,
}: UpdateProps): Promise<MeterResponse> {
  const body = {
    data: {
      type: "meters",
      attributes: values,
    },
  }

  const result = (await client.request(`/accounts/${config.id}/meters/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  })) as MeterResponse

  return result
}
