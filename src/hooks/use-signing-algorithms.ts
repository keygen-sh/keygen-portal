import { useMemo } from "react"

import { useGetAccount, useListPublicKeys } from "@/queries/accounts"

import { SigningAlgorithmPublicKeys } from "@/types/accounts"
import {
  SigningAlgorithm,
  SigningAlgorithmLabels,
  DEFAULT_SIGNING_ALGORITHM,
} from "@/types/files"

export interface SigningAlgorithmOption {
  value: SigningAlgorithm
  label: string
  disabled: boolean
}

// signing algorithms available to the account, plus the account's default.
// opt-in algorithms, e.g. ml-dsa-87, are disabled until a key pair has been
// generated for the account.
export function useSigningAlgorithms() {
  const { data: account } = useGetAccount()
  const { data: publicKeys } = useListPublicKeys()

  const defaultAlgorithm =
    account?.attributes.signatureAlgorithm ?? DEFAULT_SIGNING_ALGORITHM

  const options = useMemo<SigningAlgorithmOption[]>(() => {
    // when public keys can't be listed, e.g. due to insufficient permissions,
    // we leave every algorithm enabled and defer to the API for validation
    const keys = publicKeys
      ? new Set(publicKeys.map((publicKey) => publicKey.attributes.algorithm))
      : null

    return Object.values(SigningAlgorithm).map((algorithm) => ({
      value: algorithm,
      label: SigningAlgorithmLabels[algorithm],
      disabled:
        keys != null && !keys.has(SigningAlgorithmPublicKeys[algorithm]),
    }))
  }, [publicKeys])

  return { defaultAlgorithm, options }
}
