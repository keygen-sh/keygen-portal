import config from "@/keygen/config"
import client from "@/keygen/client"
import { MeterListResponse, type MeterFilters } from "@/types/meters"

config.validate()

interface ListProps {
  limit?: number
  pageCursor?: string | null
  pageSize?: number
  filters?: MeterFilters
}

export default async function list({
  limit,
  pageCursor,
  pageSize,
  filters,
}: ListProps): Promise<MeterListResponse> {
  const params = new URLSearchParams()
  if (limit != null) {
    params.set("limit", limit.toString())
  }
  if (pageSize != null) {
    params.set("page[size]", pageSize.toString())
    params.set("page[cursor]", pageCursor ?? "")
  }
  if (filters?.entitlement) {
    params.set("entitlement", filters.entitlement)
  }

  const result = (await client.request(
    `/accounts/${config.id}/meters?${params.toString()}`,
    {
      method: "GET",
    },
  )) as MeterListResponse

  return result
}
