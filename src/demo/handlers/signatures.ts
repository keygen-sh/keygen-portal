import { type MockRow, randomHex } from "@/demo/server"

export const DEFAULT_SIGNATURE_ALGORITHM = "ed25519"
export const SIGNATURE_ALGORITHMS = [
  "ed25519",
  "rsa-pss-sha256",
  "rsa-sha256",
  "ecdsa-p256",
  "ecdsa-p384",
  "ml-dsa-87",
]

// newer algorithms are opt-in, i.e. an account's key pair is only
// generated on request rather than for every account
export const OPT_IN_SIGNATURE_ALGORITHMS = ["ecdsa-p384", "ml-dsa-87"]

// public key algorithms mapped to the account attribute holding the key
export const PUBLIC_KEY_ATTRIBUTES: Readonly<Record<string, string>> = {
  ed25519: "ed25519Key",
  "rsa-2048": "publicKey",
  "ecdsa-p256": "ecdsaKey",
  "ecdsa-p384": "ecdsaP384Key",
  "ml-dsa-87": "mlDsaKey",
}

// DER encoded SubjectPublicKeyInfo headers and raw key sizes, used to mock
// realistically shaped keys. the keys are random i.e. not usable.
const PUBLIC_KEY_SHAPES: Readonly<
  Record<string, { header: string; bytes: number }>
> = {
  "ecdsa-p384": {
    header: "3076301006072a8648ce3d020106052b8104002203620004",
    bytes: 96,
  },
  "ml-dsa-87": {
    header: "30820a32300b060960864801650304031303820a2100",
    bytes: 2592,
  },
}

const PEM_LINE_LENGTH = 64

function hexToBase64(hex: string): string {
  let binary = ""
  for (let index = 0; index < hex.length; index += 2) {
    binary += String.fromCharCode(parseInt(hex.slice(index, index + 2), 16))
  }
  return btoa(binary)
}

export function mockPublicKeyPem(algorithm: string): string {
  const { header, bytes } = PUBLIC_KEY_SHAPES[algorithm]
  const encoded = hexToBase64(header + randomHex(bytes * 2))
  const lines: string[] = []
  for (let index = 0; index < encoded.length; index += PEM_LINE_LENGTH) {
    lines.push(encoded.slice(index, index + PEM_LINE_LENGTH))
  }

  return [
    "-----BEGIN PUBLIC KEY-----",
    ...lines,
    "-----END PUBLIC KEY-----",
    "",
  ].join("\n")
}

export function accountSignatureAlgorithm(
  account: MockRow | null | undefined,
): string {
  const algorithm = account?.attributes.signatureAlgorithm
  return typeof algorithm === "string" && algorithm !== ""
    ? algorithm
    : DEFAULT_SIGNATURE_ALGORITHM
}

// whether the account has a key pair for the given signature algorithm, i.e.
// whether or not an opt-in key pair has been generated
export function hasKeyPair(
  account: MockRow | null | undefined,
  algorithm: string,
): boolean {
  if (!OPT_IN_SIGNATURE_ALGORITHMS.includes(algorithm)) {
    return SIGNATURE_ALGORITHMS.includes(algorithm)
  }

  const key = account?.attributes[PUBLIC_KEY_ATTRIBUTES[algorithm]]
  return typeof key === "string" && key !== ""
}
