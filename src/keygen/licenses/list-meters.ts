import config from "@/keygen/config"
import client from "@/keygen/client"
import { LicenseMeterListResponse } from "@/types/meters"

config.validate()

interface ListMetersProps {
  licenseId: string
  limit?: number
  pageCursor?: string | null
  pageSize?: number
}

export default async function listMeters({
  licenseId,
  limit,
  pageCursor,
  pageSize,
}: ListMetersProps): Promise<LicenseMeterListResponse> {
  const params = new URLSearchParams()
  if (limit != null) {
    params.set("limit", limit.toString())
  }
  if (pageSize != null) {
    params.set("page[size]", pageSize.toString())
    params.set("page[cursor]", pageCursor ?? "")
  }

  const result = (await client.request(
    `/accounts/${config.id}/licenses/${licenseId}/meters?${params.toString()}`,
    {
      method: "GET",
    },
  )) as LicenseMeterListResponse

  return result
}
