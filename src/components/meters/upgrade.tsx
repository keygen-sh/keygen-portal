import { type ReactNode } from "react"

import { Button } from "@/components/ui/button"

import { Lock } from "lucide-react"

import { PRICING_URL } from "@/lib/url"

import { useCloud } from "@/hooks/use-cloud"
import { useEdition } from "@/hooks/use-edition"

import LockedOverlay from "@/components/locked-overlay"

export default function MetersUpgrade({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const { isCloud } = useCloud()
  const { isEE } = useEdition()

  const title = isCloud
    ? "Meters is an Ent offering"
    : "Meters is an EE offering"
  const description = isCloud
    ? "Meter usage against your entitlements, with limits and overage rules. Upgrade to an Ent tier to unlock meters."
    : isEE
      ? "Meter usage against your entitlements, with limits and overage rules. Upgrade your Keygen EE license to unlock meters."
      : "Meter usage against your entitlements, with limits and overage rules. Upgrade to Keygen EE to unlock meters."

  return (
    <LockedOverlay
      className={className}
      icon={<Lock className="size-4" />}
      title={title}
      description={description}
      action={
        <Button size="sm" asChild>
          <a href={PRICING_URL} target="_blank" rel="noreferrer">
            View Pricing
          </a>
        </Button>
      }
    >
      {children}
    </LockedOverlay>
  )
}
