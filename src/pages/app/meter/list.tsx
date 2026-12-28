import { useState } from "react"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  TableHeader,
  TableHead,
  TableRow,
  TableBody,
  TableCell,
} from "@/components/ui/table"

import { cursorFromLink, useCursorSearch } from "@/hooks/use-cursors"
import { useEdition } from "@/hooks/use-edition"
import { useMeterTableColumns } from "@/hooks/use-meter-table-columns"
import { Meter } from "@/types/meters"

import { useListMeters } from "@/queries/meters"

import { useResourceLink } from "@/hooks/use-resource-link"

import { cn } from "@/lib/utils"
import { isMetersEntitlementMissing } from "@/lib/meters"

import * as Meters from "@/components/meters"
import Can from "@/components/can"
import DataTable from "@/components/data-table"
import Pagination from "@/components/pagination"
import PageHeader from "@/components/page-header"
import PageFooter from "@/components/page-footer"

const METER_SKELETON_COLUMNS = [
  "ID",
  "Entitlement",
  "Consumption strategy",
  "Overage strategy",
  "Limit",
  "Created",
] as const

const METER_SKELETON_ROWS = [
  ["w-24", "w-36", "w-20", "w-20", "w-12", "w-28"],
  ["w-24", "w-44", "w-20", "w-36", "w-16", "w-24"],
  ["w-24", "w-28", "w-20", "w-20", "w-20", "w-28"],
  ["w-24", "w-40", "w-20", "w-20", "w-12", "w-28"],
  ["w-24", "w-36", "w-20", "w-36", "w-20", "w-24"],
  ["w-24", "w-48", "w-20", "w-20", "w-16", "w-28"],
  ["w-24", "w-28", "w-20", "w-20", "w-12", "w-24"],
  ["w-24", "w-44", "w-20", "w-36", "w-20", "w-28"],
  ["w-24", "w-36", "w-20", "w-20", "w-16", "w-28"],
  ["w-24", "w-40", "w-20", "w-20", "w-12", "w-24"],
  ["w-24", "w-28", "w-20", "w-36", "w-16", "w-28"],
  ["w-24", "w-48", "w-20", "w-20", "w-20", "w-28"],
  ["w-24", "w-36", "w-20", "w-20", "w-12", "w-24"],
  ["w-24", "w-44", "w-20", "w-20", "w-16", "w-28"],
  ["w-24", "w-40", "w-20", "w-36", "w-12", "w-28"],
  ["w-24", "w-28", "w-20", "w-20", "w-20", "w-24"],
  ["w-24", "w-36", "w-20", "w-20", "w-16", "w-28"],
  ["w-24", "w-48", "w-20", "w-36", "w-12", "w-28"],
  ["w-24", "w-40", "w-20", "w-20", "w-20", "w-24"],
  ["w-24", "w-28", "w-20", "w-20", "w-12", "w-28"],
  ["w-24", "w-44", "w-20", "w-20", "w-16", "w-28"],
  ["w-24", "w-36", "w-20", "w-36", "w-20", "w-24"],
  ["w-24", "w-40", "w-20", "w-20", "w-12", "w-28"],
  ["w-24", "w-48", "w-20", "w-20", "w-16", "w-28"],
  ["w-24", "w-28", "w-20", "w-36", "w-12", "w-24"],
  ["w-24", "w-36", "w-20", "w-20", "w-20", "w-28"],
  ["w-24", "w-44", "w-20", "w-20", "w-16", "w-28"],
  ["w-24", "w-40", "w-20", "w-36", "w-12", "w-24"],
  ["w-24", "w-28", "w-20", "w-20", "w-16", "w-28"],
  ["w-24", "w-48", "w-20", "w-20", "w-20", "w-28"],
  ["w-24", "w-36", "w-20", "w-36", "w-12", "w-24"],
  ["w-24", "w-40", "w-20", "w-20", "w-16", "w-28"],
] as const

function StaticSkeleton({ className }: { className?: string }) {
  return <span className={className} />
}

function MeterTableSkeleton() {
  return (
    <div className="relative min-w-full px-2">
      <table className="min-w-full border-separate border-spacing-0 text-sm">
        <TableHeader>
          <TableRow>
            {METER_SKELETON_COLUMNS.map((column) => (
              <TableHead
                key={column}
                className="border-b border-accent bg-background text-sm select-none md:text-xs"
              >
                <div className="flex h-6 items-center px-1 text-xs text-content-muted">
                  {column}
                </div>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {METER_SKELETON_ROWS.map((row, rowIndex) => (
            <TableRow key={rowIndex} className="pointer-events-none">
              {row.map((width, columnIndex) => (
                <TableCell
                  key={columnIndex}
                  className="border-b border-accent bg-background"
                >
                  {columnIndex === 2 || columnIndex === 3 ? (
                    <StaticSkeleton
                      className={cn(
                        "block h-[14px] animate-none rounded-[3px] bg-secondary/20",
                        width,
                      )}
                    />
                  ) : columnIndex === 0 ? (
                    <StaticSkeleton
                      className={cn(
                        "block h-5 rounded-sm bg-content-subdued/30",
                        width,
                      )}
                    />
                  ) : (
                    <StaticSkeleton
                      className={cn("block h-3 rounded-sm bg-accent", width)}
                    />
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </table>
    </div>
  )
}

export default function MetersList() {
  const pagination = useCursorSearch()
  const { page, pageSize, cursor, goToPage } = pagination
  const { isEE } = useEdition()
  const columns = useMeterTableColumns()

  const {
    data: meters,
    links,
    isLoading: metersLoading,
    error: metersError,
  } = useListMeters(
    {
      cursor,
      pageSize,
    },
    { enabled: isEE },
  )

  const metersLocked = !isEE || isMetersEntitlementMissing(metersError)

  const nextCursor = cursorFromLink(links?.next)

  const resourceLink = useResourceLink()

  const [open, setOpen] = useState(false)

  return (
    <section className="flex h-screen flex-col">
      <PageHeader title="Meters">
        {!metersLocked && (
          <>
            <Can permission="meter.create">
              <Button
                size="sm"
                disabled={metersLoading}
                onClick={() => setOpen(true)}
              >
                New Meter
              </Button>
            </Can>
            <Meters.Form.Create open={open} onOpenChange={setOpen} />
          </>
        )}
      </PageHeader>

      {!metersLocked ? (
        <DataTable<Meter>
          data={meters}
          pagination={pagination}
          columns={columns}
          isLoading={metersLoading}
          getRowLink={(meter) => resourceLink(meter)}
        />
      ) : (
        <div className="min-h-0 flex-1 overflow-hidden">
          <Meters.Upgrade className="h-full">
            <ScrollArea className="h-full overflow-auto">
              <MeterTableSkeleton />
            </ScrollArea>
          </Meters.Upgrade>
        </div>
      )}

      <PageFooter>
        <Pagination
          page={page}
          hasNext={!!nextCursor}
          onPageChange={(nextPage) => goToPage(nextPage, nextCursor)}
          isLoading={metersLoading}
        />
      </PageFooter>
    </section>
  )
}
