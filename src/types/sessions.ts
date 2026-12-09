import { APIResponse, Resource, Relationship, Linkage } from "@/types/api"

export type SessionAttributes = {
  ip: string
  userAgent: string | null
  expiry: string
  lastUsed: string | null
  created: string
  updated: string
}

export type SessionRelationships = {
  account: Relationship<Linkage<"accounts">>
  environment?: Relationship<Linkage<"environments">>
  bearer: Relationship<Linkage<"users"> | Linkage<"licenses">>
}

export type Session = Resource<
  "sessions",
  SessionAttributes,
  SessionRelationships
>

export type SessionResponse = APIResponse<Session>
export type SessionListResponse = APIResponse<Session[]>

export const SessionAttributeDescriptions: Readonly<
  Record<keyof Omit<SessionAttributes, "updated">, string>
> = {
  ip: "The IP address the session was created from.",
  userAgent: "The user agent of the browser the session was created from.",
  expiry:
    "The timestamp for when the session expires. Requests using an expired session will be rejected.",
  lastUsed: "The timestamp for when the session was last used.",
  created: "The timestamp for when the session was created.",
}
