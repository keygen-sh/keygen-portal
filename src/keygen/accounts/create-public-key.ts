import config from "@/keygen/config"
import client from "@/keygen/client"
import { PRIVATE_API_PREFIX } from "@/keygen/analytics/prefix"
import { PublicKeyAlgorithm, PublicKeyResponse } from "@/types/accounts"

config.validate()

interface CreatePublicKeyProps {
  algorithm: PublicKeyAlgorithm
}

// generates the account's key pair for an opt-in algorithm
export default async function createPublicKey({
  algorithm,
}: CreatePublicKeyProps): Promise<PublicKeyResponse> {
  const body = {
    data: {
      type: "public-keys",
      attributes: { algorithm },
    },
  }

  const result = (await client.request(`/accounts/${config.id}/public-keys`, {
    method: "POST",
    prefix: PRIVATE_API_PREFIX,
    body: JSON.stringify(body),
  })) as PublicKeyResponse

  return result
}
