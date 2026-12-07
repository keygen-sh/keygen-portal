import { AttributeType } from "@/components/attribute/value"

import { WebhookEvent } from "@/types/webhook-events"

export const webhookEventAttributeTypeSchema: Record<
  keyof Omit<
    WebhookEvent["attributes"],
    "payload" | "lastResponseBody" | "created" | "updated"
  >,
  AttributeType
> = {
  endpoint: "raw",
  event: "raw",
  status: "enum",
  apiVersion: "raw",
  lastResponseCode: "number",
}

export function formatWebhookEventBody(body: string | null): string {
  if (body == null || body === "") return ""

  try {
    return JSON.stringify(JSON.parse(body), null, 2)
  } catch {
    return body
  }
}
