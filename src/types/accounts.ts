import { APIResponse, Resource, Relationship, Linkage } from "@/types/api"
import { Writable } from "@/types/utility"
import { SigningAlgorithm } from "@/types/files"

export type AccountAttributes = {
  name: string
  slug: string
  apiVersion: string
  signatureAlgorithm: SigningAlgorithm
  status: string
  protected: boolean
  created: string
  updated: string
}

export type AccountRelationships = {
  billing: Relationship<Linkage<"billings">>
  plan: Relationship<Linkage<"plans">>
  settings: Relationship<Linkage<"settings">[]>
}

export type Account = Resource<
  "accounts",
  AccountAttributes,
  AccountRelationships
>

export type AccountResponse = APIResponse<Account>

export const AccountAttributeDescriptions: Readonly<
  Record<keyof Writable<AccountAttributes>, string>
> = {
  name: "The name of the account.",
  slug: "We recommend that you use your account ID instead of your account slug when integrating Keygen within your product.",
  apiVersion:
    "Your account's pinned API version. Before changing this, we recommend testing against the new API version via the Keygen-Version header first.",
  signatureAlgorithm:
    "Your account's default signature algorithm, used to sign API responses, license files, machine files, and new webhook endpoints when an algorithm isn't explicitly requested.",
  status: "The current status of the account.",
  protected:
    "When an account is protected, only admins can create user, license and machine resources.",
} as const

export const AccountFormFieldDescriptions: Readonly<
  typeof AccountAttributeDescriptions & {
    defaultUserPermissions: string
    defaultLicensePermissions: string
  }
> = {
  ...AccountAttributeDescriptions,
  slug: "Be aware: changing your account slug could break existing integrations that utilize it.",
  apiVersion: "Manage your account's pinned API version.",
  signatureAlgorithm:
    "Be aware: changing your account's default signature algorithm could break existing integrations that verify signatures using the current algorithm.",
  protected:
    "When an account is protected, only admins can create user, license and machine resources.",
  defaultUserPermissions:
    "The default permission set for new users. Changes are not retroactive.",
  defaultLicensePermissions:
    "The default permission set for new licenses. Changes are not retroactive.",
} as const

export enum PublicKeyAlgorithm {
  Ed25519 = "ed25519",
  EcdsaP256 = "ecdsa-p256",
  EcdsaP384 = "ecdsa-p384",
  MlDsa87 = "ml-dsa-87",
  Rsa2048 = "rsa-2048",
}

// key pairs for newer algorithms are opt-in, i.e. generated on request
export const OptInPublicKeyAlgorithms: readonly PublicKeyAlgorithm[] = [
  PublicKeyAlgorithm.EcdsaP384,
  PublicKeyAlgorithm.MlDsa87,
] as const

export const SigningAlgorithmPublicKeys: Readonly<
  Record<SigningAlgorithm, PublicKeyAlgorithm>
> = {
  [SigningAlgorithm.Ed25519]: PublicKeyAlgorithm.Ed25519,
  [SigningAlgorithm.EcdsaP256]: PublicKeyAlgorithm.EcdsaP256,
  [SigningAlgorithm.EcdsaP384]: PublicKeyAlgorithm.EcdsaP384,
  [SigningAlgorithm.MlDsa87]: PublicKeyAlgorithm.MlDsa87,
  [SigningAlgorithm.RsaPssSha256]: PublicKeyAlgorithm.Rsa2048,
  [SigningAlgorithm.RsaSha256]: PublicKeyAlgorithm.Rsa2048,
} as const

export type PublicKeyAttributes = {
  algorithm: PublicKeyAlgorithm
  key: string
}

export type PublicKeyRelationships = {
  account: Relationship<Linkage<"accounts">>
}

export type PublicKey = Resource<
  "public-keys",
  PublicKeyAttributes,
  PublicKeyRelationships
>

export type PublicKeyResponse = APIResponse<PublicKey>
export type PublicKeyListResponse = APIResponse<PublicKey[]>

export const PublicKeyLabels: Readonly<Record<PublicKeyAlgorithm, string>> = {
  [PublicKeyAlgorithm.Ed25519]: "Ed25519 128-bit Verify Key",
  [PublicKeyAlgorithm.EcdsaP256]: "ECDSA P-256 Public Key",
  [PublicKeyAlgorithm.EcdsaP384]: "ECDSA P-384 Public Key",
  [PublicKeyAlgorithm.MlDsa87]: "ML-DSA-87 Public Key",
  [PublicKeyAlgorithm.Rsa2048]: "RSA 2048-bit Public Key",
} as const

export const PublicKeyDescriptions: Readonly<
  Record<PublicKeyAlgorithm, string>
> = {
  [PublicKeyAlgorithm.Ed25519]:
    "Your account's Ed25519 verify key, used to verify signed license files, license keys, API responses, and webhooks.",
  [PublicKeyAlgorithm.EcdsaP256]:
    "Your account's ECDSA P-256 public key, used to verify signed license files, license keys, API responses, and webhooks.",
  [PublicKeyAlgorithm.EcdsaP384]:
    "Your account's ECDSA P-384 public key, used to verify signed license files, API responses, and webhooks. Not available for signed license keys.",
  [PublicKeyAlgorithm.MlDsa87]:
    "Your account's post-quantum ML-DSA-87 public key, used to verify signed license files, API responses, and webhooks. Not available for signed license keys.",
  [PublicKeyAlgorithm.Rsa2048]:
    "Your account's RSA 2048-bit public key, used to verify signed license files, license keys, API responses, and webhooks.",
} as const

export type AccountSettingAttributes = {
  key: string
  value: string[]
  created: string
  updated: string
}

export type AccountSetting = Resource<"settings", AccountSettingAttributes>
export type AccountSettingListResponse = APIResponse<AccountSetting[]>
