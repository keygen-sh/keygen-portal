import config from "@/keygen/config"
import client from "@/keygen/client"
import { PRIVATE_API_PREFIX } from "@/keygen/analytics/prefix"
import { APIResponse } from "@/types/api"

config.validate()

interface RevokeProps {
  id: string
}

export default async function revoke({
  id,
}: RevokeProps): Promise<APIResponse<null>> {
  return client.request<null>(`/accounts/${config.id}/sessions/${id}`, {
    method: "DELETE",
    prefix: PRIVATE_API_PREFIX,
    root: true,
  })
}
