import { humanize } from "@/lib/utils"
import { meterAttributeTypeSchema } from "@/lib/meters"

import { Meter } from "@/types/meters"

import AttributeGroup from "@/components/meters/attribute-group"

type Key = keyof typeof meterAttributeTypeSchema

interface AllAttributesProps {
  meter: Meter
  className?: string
}

export default function AllAttributes({
  meter,
  className,
}: AllAttributesProps): React.ReactElement {
  const keys = (Object.keys(meterAttributeTypeSchema) as Key[]).sort((a, b) =>
    humanize(a).localeCompare(humanize(b)),
  )

  return (
    <AttributeGroup
      meter={meter}
      title="Attributes"
      keys={keys}
      className={className}
    />
  )
}
