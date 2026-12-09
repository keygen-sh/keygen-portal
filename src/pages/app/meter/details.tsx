import { useState } from "react"
import { useParams, notFound } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbPage,
  BreadcrumbLink,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
} from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"

import {
  Menu,
  GitFork,
  Logs,
  Copy,
  SquarePlus,
  SquarePen,
  EllipsisVertical,
} from "lucide-react"

import {
  MeterAttributeDescriptions,
  MeterConsumptionStrategyLabels,
  MeterConsumptionStrategyVariants,
  MeterConsumptionStrategyDescriptions,
  MeterOverageStrategyLabels,
  MeterOverageStrategyVariants,
  MeterOverageStrategyDescriptions,
} from "@/types/meters"

import { useMobile } from "@/hooks/use-mobile"
import { useSidebarTab } from "@/hooks/use-sidebar-tab"
import { useBackNavigate } from "@/hooks/use-back-navigate"
import { useBreadcrumbBackNavigate } from "@/hooks/use-breadcrumb-back-navigate"
import { useGetMeter, useRemoveMeter } from "@/queries/meters"

import { toast } from "@/lib/toast"
import { truncateId } from "@/lib/truncate"
import { copyToClipboard } from "@/lib/clipboard"

import * as Meters from "@/components/meters"
import * as Property from "@/components/property"
import * as EventLogs from "@/components/event-logs"
import * as Attribute from "@/components/attribute"
import Can from "@/components/can"
import PageHeader from "@/components/page-header"
import TabsSwitch from "@/components/tabs-switch"
import BackButton from "@/components/back-button"
import ResourceLink from "@/components/resource-link"
import TooltipBadge from "@/components/tooltip-badge"
import CollapsibleCard from "@/components/collapsible-card"
import ConfirmationModal from "@/components/confirmation-modal"
import DocumentTitle from "@/components/document-title"

export default function MeterDetails() {
  const { id } = useParams({
    from: "/$accountId/app/meters/$id",
  })
  const {
    data: meter,
    isLoading: meterLoading,
    isFetching: meterFetching,
    isError: meterError,
  } = useGetMeter(id)

  const removeMeter = useRemoveMeter(id)

  const back = useBackNavigate()
  const breadcrumbBack = useBreadcrumbBackNavigate()

  const isMobile = useMobile()
  const [tab, setTab] = useSidebarTab()
  const [open, setOpen] = useState({
    edit: false,
    delete: false,
    attributes: false,
  })

  if (meterError && !meterFetching) {
    notFound({ throw: true })
  }

  const toggleOpen = (key: keyof typeof open, value: boolean) => {
    setOpen((prev) => ({ ...prev, [key]: value }))
  }

  const handleDeleteMeter = async () => {
    try {
      await removeMeter.mutateAsync()
      toast({ message: "Meter deleted", variant: "success" })
      await back()
    } catch {
      toast({ message: "Failed to delete meter", variant: "error" })
    }
  }

  return (
    <section className="flex h-screen w-full">
      <DocumentTitle title={`Meter: ${truncateId(id)}`} />
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader>
          <Breadcrumb className="flex-1">
            <BreadcrumbList className="text-base">
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="cursor-pointer"
                  onClick={() => breadcrumbBack()}
                >
                  Meters
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {meter ? (
                  <BreadcrumbPage>{truncateId(meter.id)}</BreadcrumbPage>
                ) : (
                  <Skeleton className="h-6 w-32" />
                )}
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          {isMobile ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  disabled={meterLoading}
                  className="text-content-muted"
                >
                  <EllipsisVertical className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="mr-4 p-0">
                <Can permission="meter.update">
                  <DropdownMenuItem
                    onClick={(e) => {
                      toggleOpen("edit", true)
                      e.currentTarget.blur()
                    }}
                    className="pb-2 text-base"
                  >
                    Edit
                  </DropdownMenuItem>
                  <Separator />
                </Can>
                <Can permission="meter.delete">
                  <DropdownMenuItem
                    onClick={(e) => {
                      toggleOpen("delete", true)
                      e.currentTarget.blur()
                    }}
                    className="pb-2 text-base"
                  >
                    Delete
                  </DropdownMenuItem>
                </Can>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center space-x-2">
              <Can permission="meter.update">
                <Button
                  variant="outline"
                  disabled={meterLoading}
                  onClick={() => toggleOpen("edit", true)}
                >
                  Edit
                </Button>
              </Can>
              <Can permission="meter.delete">
                <Button
                  variant="outline"
                  disabled={meterLoading}
                  onClick={() => toggleOpen("delete", true)}
                >
                  Delete
                </Button>
              </Can>
            </div>
          )}
        </PageHeader>

        {meter ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-4 py-6 md:px-10 md:py-8">
              <BackButton className="mb-8" />

              <div className="mb-2 flex flex-wrap gap-2">
                <TooltipBadge
                  value={
                    MeterConsumptionStrategyLabels[
                      meter.attributes.consumptionStrategy
                    ]
                  }
                  variant={
                    MeterConsumptionStrategyVariants[
                      meter.attributes.consumptionStrategy
                    ]
                  }
                  tooltip={
                    MeterConsumptionStrategyDescriptions[
                      meter.attributes.consumptionStrategy
                    ]
                  }
                  className="px-1 text-xs"
                />
                <TooltipBadge
                  value={
                    MeterOverageStrategyLabels[meter.attributes.overageStrategy]
                  }
                  variant={
                    MeterOverageStrategyVariants[
                      meter.attributes.overageStrategy
                    ]
                  }
                  tooltip={
                    MeterOverageStrategyDescriptions[
                      meter.attributes.overageStrategy
                    ]
                  }
                  className="px-1 text-xs"
                />
              </div>

              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(meter.id)}
                  className="w-fit"
                >
                  {meter.id}
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>

              <div className="mt-6 space-y-6 md:mt-8">
                <CollapsibleCard title="Attributes">
                  <div className="md:grid md:grid-cols-2 md:gap-x-6 md:divide-x md:divide-dashed">
                    <div className="space-y-4 md:pr-3">
                      <Attribute.Field
                        variant="none"
                        label="Consumption strategy"
                        value={
                          <Attribute.Value
                            type="enum"
                            value={meter.attributes.consumptionStrategy}
                            tooltip={
                              MeterAttributeDescriptions.consumptionStrategy
                            }
                          />
                        }
                      />
                      <Attribute.Field
                        variant="none"
                        label="Overage strategy"
                        value={
                          <Attribute.Value
                            type="enum"
                            value={meter.attributes.overageStrategy}
                            tooltip={MeterAttributeDescriptions.overageStrategy}
                          />
                        }
                      />
                    </div>
                    <div className="mt-4 space-y-4 md:mt-0 md:pl-3">
                      <Attribute.Field
                        variant="none"
                        label="Limit"
                        value={
                          <Attribute.Value
                            type="number"
                            value={meter.attributes.limit}
                            tooltip={MeterAttributeDescriptions.limit}
                            emptyLabel="Unlimited"
                          />
                        }
                      />
                    </div>
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="Relationships">
                  <div className="grid gap-4">
                    <Attribute.Field
                      variant="text"
                      label="Environment"
                      value={
                        <ResourceLink
                          linkage={meter.relationships.environment?.data}
                          emptyLabel="Global"
                        />
                      }
                    />
                    <Attribute.Field
                      variant="text"
                      label="Entitlement"
                      value={
                        <ResourceLink
                          linkage={meter.relationships.entitlement?.data}
                        />
                      }
                    />
                  </div>
                </CollapsibleCard>

                {isMobile && (
                  <Button
                    variant="outline"
                    onClick={() => toggleOpen("attributes", true)}
                    className="w-full text-content-muted"
                  >
                    <Logs className="mt-0.5 size-4 text-content-normal" />
                    View All Attributes
                  </Button>
                )}
              </div>
            </div>
          </ScrollArea>
        ) : (
          <div className="space-y-4 p-4 md:px-10 md:py-8">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-6 w-32" />
            <div className="mb-8 flex items-center gap-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-8 w-32" />
            </div>

            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        )}
      </div>

      {!isMobile && (
        <Tabs value={tab} onValueChange={setTab}>
          <Sidebar className="w-64 shrink-0" side="right">
            <SidebarHeader className="min-h-[70px] justify-end p-0">
              <TabsSwitch
                options={[
                  { value: "overview", label: "Overview", icon: Menu },
                  { value: "events", label: "Events", icon: GitFork },
                ]}
              />
            </SidebarHeader>
            <SidebarContent>
              <TabsContent value="overview">
                {meter ? (
                  <>
                    <Property.Section title="Properties" className="p-4">
                      <Property.Field
                        icon={SquarePlus}
                        label="Created at"
                        type="date"
                        value={meter.attributes.created}
                      />
                      <Property.Field
                        icon={SquarePen}
                        label="Updated at"
                        type="date"
                        value={meter.attributes.updated}
                      />
                    </Property.Section>
                    <Separator />
                  </>
                ) : (
                  <div className="flex flex-col space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-1/3" />
                  </div>
                )}
              </TabsContent>

              <TabsContent
                value="events"
                className="flex min-h-0 flex-1 flex-col p-0"
              >
                <EventLogs.Feed
                  compact
                  filters={{ resource: { type: "meter", id } }}
                />
              </TabsContent>
            </SidebarContent>
            <SidebarFooter className="p-4">
              <Button
                variant="outline"
                onClick={() => toggleOpen("attributes", true)}
                className="w-full text-content-muted"
              >
                <Logs className="mt-0.5 size-4 text-content-normal" />
                View All Attributes
              </Button>
            </SidebarFooter>
          </Sidebar>
        </Tabs>
      )}

      <Meters.Form.Edit
        open={open.edit}
        onOpenChange={(value) => toggleOpen("edit", value)}
      />

      <ConfirmationModal
        title={`Delete ${truncateId(id)}`}
        description="Are you sure you want to delete this meter?"
        open={open.delete}
        disabled={meterLoading}
        onClose={() => toggleOpen("delete", false)}
        onConfirm={handleDeleteMeter}
        label="Delete"
        variant="destructive"
        confirmText="delete meter"
      />

      {meter && (
        <Meters.Dialog.Advanced
          id={meter.id}
          open={open.attributes}
          onOpenChange={() => toggleOpen("attributes", false)}
        />
      )}
    </section>
  )
}
