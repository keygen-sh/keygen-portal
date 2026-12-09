import config from "@/keygen/config"
import client from "@/keygen/client"
import { PRIVATE_API_PREFIX } from "@/keygen/analytics/prefix"
import { PublicKeyListResponse } from "@/types/accounts"

config.validate()

export default async function publicKeys(): Promise<PublicKeyListResponse> {
  const result = (await client.request(`/accounts/${config.id}/public-keys`, {
    method: "GET",
    prefix: PRIVATE_API_PREFIX,
  })) as PublicKeyListResponse

  return result
}
