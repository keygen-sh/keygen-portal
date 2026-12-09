import config from "@/keygen/config"
import client from "@/keygen/client"
import { PRIVATE_API_PREFIX } from "@/keygen/analytics/prefix"
import { SessionListResponse } from "@/types/sessions"

config.validate()

interface ListProps {
  pageCursor?: string | null
  pageSize?: number
}

export default async function list({
  pageCursor,
  pageSize,
}: ListProps): Promise<SessionListResponse> {
  const params = new URLSearchParams()

  if (pageSize != null) {
    params.set("page[size]", pageSize.toString())
    params.set("page[cursor]", pageCursor ?? "")
  }

  const result = (await client.request(
    `/accounts/${config.id}/sessions?${params.toString()}`,
    {
      method: "GET",
      prefix: PRIVATE_API_PREFIX,
      root: true,
    },
  )) as SessionListResponse

  return result
}
