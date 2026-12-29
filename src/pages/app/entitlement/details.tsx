import { useState } from "react"
import { useParams, notFound } from "@tanstack/react-router"

import { Badge } from "@/components/ui/badge"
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

import { EntitlementAttributeDescriptions } from "@/types/entitlements"

import { useMobile } from "@/hooks/use-mobile"
import { useEdition } from "@/hooks/use-edition"
import { usePermissions } from "@/hooks/use-permissions"
import { useSidebarTab } from "@/hooks/use-sidebar-tab"
import { useBackNavigate } from "@/hooks/use-back-navigate"
import { useBreadcrumbBackNavigate } from "@/hooks/use-breadcrumb-back-navigate"
import { useListMeters } from "@/queries/meters"
import { useGetEntitlement, useRemoveEntitlement } from "@/queries/entitlements"

import { toast } from "@/lib/toast"
import { copyToClipboard } from "@/lib/clipboard"
import { isMetersEntitlementMissing } from "@/lib/meters"

import * as Property from "@/components/property"
import * as EventLogs from "@/components/event-logs"
import * as Attribute from "@/components/attribute"
import * as Entitlements from "@/components/entitlements"
import Can from "@/components/can"
import Metadata from "@/components/metadata"
import PageHeader from "@/components/page-header"
import TabsSwitch from "@/components/tabs-switch"
import BackButton from "@/components/back-button"
import ResourceLink from "@/components/resource-link"
import CollapsibleCard from "@/components/collapsible-card"
import ConfirmationModal from "@/components/confirmation-modal"
import DocumentTitle from "@/components/document-title"

export default function EntitlementDetails() {
  const { id } = useParams({
    from: "/$accountId/app/entitlements/$id",
  })
  const {
    data: entitlement,
    isLoading: entitlementLoading,
    isFetching: entitlementFetching,
    isError: entitlementError,
  } = useGetEntitlement(id)

  const { isEE } = useEdition()
  const { can } = usePermissions()
  const {
    data: meters,
    isLoading: metersLoading,
    isFetching: metersFetching,
    error: metersError,
  } = useListMeters(
    { filters: { entitlement: entitlement?.id } },
    { enabled: isEE && can("meter.read") && !!entitlement },
  )
  const metersLocked = !isEE || isMetersEntitlementMissing(metersError)

  const deleteEntitlement = useRemoveEntitlement(id)

  const back = useBackNavigate()
  const breadcrumbBack = useBreadcrumbBackNavigate()

  const isMobile = useMobile()
  const [tab, setTab] = useSidebarTab()
  const [open, setOpen] = useState({
    edit: false,
    delete: false,
    attributes: false,
  })

  if (entitlementError && !entitlementFetching) {
    notFound({ throw: true })
  }

  const toggleOpen = (key: keyof typeof open, value: boolean) => {
    setOpen((prev) => ({ ...prev, [key]: value }))
  }

  const handleDeleteEntitlement = () => {
    if (!entitlement) return

    deleteEntitlement.mutate(undefined, {
      onSuccess: async () => {
        toast({
          message: "Entitlement deleted",
          variant: "success",
        })
        await back()
      },
    })
  }

  return (
    <section className="flex h-screen w-full">
      <DocumentTitle
        title={`Entitlement: ${entitlement?.attributes.name || id}`}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader>
          <Breadcrumb className="flex-1">
            <BreadcrumbList className="text-base">
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="cursor-pointer"
                  onClick={() => breadcrumbBack()}
                >
                  Entitlements
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {entitlement ? (
                  <BreadcrumbPage>{entitlement.attributes.name}</BreadcrumbPage>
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
                  disabled={entitlementLoading}
                  className="text-content-muted"
                >
                  <EllipsisVertical className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="mr-4 p-0">
                <Can permission="entitlement.update">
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
                <Can permission="entitlement.delete">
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
              <Can permission="entitlement.update">
                <Button
                  variant="outline"
                  disabled={entitlementLoading}
                  onClick={() => toggleOpen("edit", true)}
                >
                  Edit
                </Button>
              </Can>
              <Can permission="entitlement.delete">
                <Button
                  variant="outline"
                  disabled={entitlementLoading}
                  onClick={() => toggleOpen("delete", true)}
                >
                  Delete
                </Button>
              </Can>
            </div>
          )}
        </PageHeader>

        {entitlement ? (
          <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-4 py-6 md:px-10 md:py-8">
              <BackButton className="mb-8" />

              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <h1 className="font-owners-wide text-2xl font-medium">
                  {entitlement.attributes.name}
                </h1>
                <Button
                  variant="clipboard"
                  size="clipboard"
                  onClick={() => copyToClipboard(entitlement.id)}
                  className="w-fit pb-0.5"
                >
                  {entitlement.id}
                  <Copy className="size-4 pt-0.5 md:size-3" />
                </Button>
              </div>

              <div className="mt-6 space-y-6 md:mt-8">
                <CollapsibleCard title="Attributes">
                  <Attribute.Field
                    variant="none"
                    label="Code"
                    value={
                      <Attribute.Value
                        type="raw"
                        value={entitlement.attributes.code}
                        tooltip={EntitlementAttributeDescriptions.code}
                      />
                    }
                  />
                </CollapsibleCard>

                <CollapsibleCard title="Relationships">
                  <div className="grid gap-4">
                    <Attribute.Field
                      variant="text"
                      label="Environment"
                      value={
                        <ResourceLink
                          linkage={entitlement.relationships.environment?.data}
                          emptyLabel="Global"
                        />
                      }
                    />
                    {!metersLocked && (
                      <Can permission="meter.read">
                        <Attribute.Field
                          variant="text"
                          label="Meter"
                          value={
                            metersError ? (
                              <Badge variant="destructive">ERROR</Badge>
                            ) : metersLoading || metersFetching ? (
                              <Skeleton className="h-5 w-32 rounded-sm" />
                            ) : meters.length > 0 ? (
                              <ResourceLink
                                linkage={{ type: "meters", id: meters[0].id }}
                              />
                            ) : (
                              <span className="text-content-subdued">None</span>
                            )
                          }
                        />
                      </Can>
                    )}
                  </div>
                </CollapsibleCard>

                <CollapsibleCard title="Metadata" contentClass="p-0">
                  <Metadata resource={entitlement} />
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
                {entitlement ? (
                  <>
                    <Property.Section title="Properties" className="p-4">
                      <Property.Field
                        icon={SquarePlus}
                        label="Created at"
                        type="date"
                        value={entitlement.attributes.created}
                      />
                      <Property.Field
                        icon={SquarePen}
                        label="Updated at"
                        type="date"
                        value={entitlement.attributes.updated}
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
                  filters={{ resource: { type: "entitlement", id } }}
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

      <Entitlements.Form.Edit
        open={open.edit}
        onOpenChange={(value) => toggleOpen("edit", value)}
      />

      <ConfirmationModal
        title={`Delete ${entitlement?.attributes.name}`}
        description="Are you sure you want to delete this entitlement?"
        open={open.delete}
        disabled={entitlementLoading}
        onClose={() => toggleOpen("delete", false)}
        onConfirm={handleDeleteEntitlement}
        label="Delete"
        variant="destructive"
        confirmText={entitlement?.attributes.name || "delete entitlement"}
      />

      {entitlement && (
        <Entitlements.Dialog.Advanced
          id={entitlement.id}
          open={open.attributes}
          onOpenChange={() => toggleOpen("attributes", false)}
        />
      )}
    </section>
  )
}
