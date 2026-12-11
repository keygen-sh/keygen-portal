import { useMemo } from "react"

import { Consumption } from "@/types/consumptions"

import { createTableColumnHelper } from "@/lib/tables"

import * as Tables from "@/components/tables"
import { TimestampCell } from "@/components/timestamp"

const column = createTableColumnHelper<Consumption>()

export function useConsumptionTableColumns() {
  const columns = useMemo(
    () => [
      column.rel("entitlement", {
        sortingFn: "alphanumeric",
        header: "Entitlement",
        cell: (info) => (
          <Tables.EntitlementCell id={info.getValue()?.data?.id} />
        ),
      }),
      column.attr("amount", {
        header: "Amount",
      }),
      column.attr("created", {
        sortingFn: "datetime",
        header: "Created",
        cell: (info) => <TimestampCell value={info.getValue()} />,
      }),
    ],
    [],
  )

  return columns
}
