import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Dialog,
  DialogHeader,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"

import { usePagination } from "@/hooks/use-pagination"
import { useCursors, cursorFromLink } from "@/hooks/use-cursors"
import { useConsumptionTableColumns } from "@/hooks/use-consumption-table-columns"

import { useListLicenseConsumptions } from "@/queries/licenses"

import { Consumption } from "@/types/consumptions"

import DataTable from "@/components/data-table"
import Pagination from "@/components/pagination"
import PageFooter from "@/components/page-footer"

const PAGE_SIZE = 15

interface LicenseConsumptionsDialogProps {
  id: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function LicenseConsumptionsDialog({
  id,
  open,
  onOpenChange,
}: LicenseConsumptionsDialogProps) {
  const { page, setPage } = usePagination()
  const { cursor, goToPage } = useCursors(page, setPage)

  const columns = useConsumptionTableColumns()

  const {
    data: consumptions,
    links,
    isLoading,
  } = useListLicenseConsumptions(
    id,
    { cursor, pageSize: PAGE_SIZE },
    { enabled: open },
  )

  const nextCursor = cursorFromLink(links?.next)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-screen min-w-screen flex-col overflow-hidden rounded-none p-0 md:h-[calc(100dvh-16rem)] md:max-w-4xl md:min-w-auto md:rounded-md">
        <DialogHeader className="h-fit border-b border-accent p-2">
          <DialogDescription className="flex h-5 items-center space-x-1 text-xs">
            Viewing all license consumptions
          </DialogDescription>
          <DialogTitle className="text-start text-sm">Consumptions</DialogTitle>
        </DialogHeader>

        <ScrollArea className="min-h-0 flex-1">
          <DataTable<Consumption>
            data={consumptions}
            pagination={{ page, pageSize: PAGE_SIZE }}
            columns={columns}
            isLoading={isLoading}
          />
        </ScrollArea>

        <PageFooter>
          <Pagination
            page={page}
            hasNext={!!nextCursor}
            onPageChange={(nextPage) => goToPage(nextPage, nextCursor)}
            isLoading={isLoading}
          />
        </PageFooter>
      </DialogContent>
    </Dialog>
  )
}
