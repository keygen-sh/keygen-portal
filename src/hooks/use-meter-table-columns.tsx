import { useMemo } from "react"

import { Badge } from "@/components/ui/badge"

import {
  Meter,
  MeterConsumptionStrategyLabels,
  MeterConsumptionStrategyVariants,
  MeterOverageStrategyLabels,
  MeterOverageStrategyVariants,
} from "@/types/meters"

import { createTableColumnHelper } from "@/lib/tables"

import * as Tables from "@/components/tables"
import { TimestampCell } from "@/components/timestamp"
import ClipboardButton from "@/components/clipboard-button"

const column = createTableColumnHelper<Meter>()

export function useMeterTableColumns() {
  const columns = useMemo(
    () => [
      column.id({
        header: "ID",
        cell: (info) => <ClipboardButton value={info.getValue()} />,
      }),
      column.rel("entitlement", {
        sortingFn: "alphanumeric",
        header: "Entitlement",
        cell: (info) => (
          <Tables.EntitlementCell id={info.getValue()?.data?.id} />
        ),
      }),
      column.attr("consumptionStrategy", {
        header: "Consumption strategy",
        cell: (info) => {
          const strategy = info.getValue()
          return (
            <Badge variant={MeterConsumptionStrategyVariants[strategy]}>
              {MeterConsumptionStrategyLabels[strategy]}
            </Badge>
          )
        },
      }),
      column.attr("overageStrategy", {
        header: "Overage strategy",
        cell: (info) => {
          const strategy = info.getValue()
          return (
            <Badge variant={MeterOverageStrategyVariants[strategy]}>
              {MeterOverageStrategyLabels[strategy]}
            </Badge>
          )
        },
      }),
      column.attr("limit", {
        header: "Limit",
        cell: (info) => {
          const value = info.getValue()
          if (value == null) return <Tables.EmptyCell label="Unlimited" />
          return value
        },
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
