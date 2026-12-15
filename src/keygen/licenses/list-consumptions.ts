import config from "@/keygen/config"
import client from "@/keygen/client"
import { ConsumptionListResponse } from "@/types/consumptions"

config.validate()

interface ListConsumptionsProps {
  licenseId: string
  pageCursor?: string | null
  pageSize?: number
}

export default async function listConsumptions({
  licenseId,
  pageCursor,
  pageSize,
}: ListConsumptionsProps): Promise<ConsumptionListResponse> {
  const params = new URLSearchParams()
  if (pageSize != null) {
    params.set("page[size]", pageSize.toString())
    params.set("page[cursor]", pageCursor ?? "")
  }

  const result = (await client.request(
    `/accounts/${config.id}/licenses/${licenseId}/consumptions?${params.toString()}`,
    {
      method: "GET",
    },
  )) as ConsumptionListResponse

  return result
}
