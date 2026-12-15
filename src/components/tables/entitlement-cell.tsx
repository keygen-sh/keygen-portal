import { useGetEntitlement } from "@/queries/entitlements"

import ResourceCell from "./resource-cell"

interface EntitlementCellProps {
  id: string | undefined
}

export default function EntitlementCell({
  id,
}: EntitlementCellProps): React.ReactElement {
  if (!id) return <ResourceCell isEmpty />
  return <EntitlementCellContent id={id} />
}

function EntitlementCellContent({ id }: { id: string }): React.ReactElement {
  const { data, isLoading: entitlementLoading } = useGetEntitlement(id)

  return (
    <ResourceCell isEmpty={!data} isLoading={entitlementLoading}>
      {data?.attributes.name}
    </ResourceCell>
  )
}
