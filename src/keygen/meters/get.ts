import config from "@/keygen/config"
import client from "@/keygen/client"
import { MeterResponse } from "@/types/meters"

config.validate()

interface GetProps {
  id: string
}

export default async function get({ id }: GetProps): Promise<MeterResponse> {
  const result = (await client.request(`/accounts/${config.id}/meters/${id}`, {
    method: "GET",
  })) as MeterResponse

  return result
}
