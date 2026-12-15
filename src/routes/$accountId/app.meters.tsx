import { createFileRoute } from "@tanstack/react-router"
import * as Page from "@/pages/index"
import { requirePermission } from "@/lib/permissions"
import { titleHead } from "@/lib/document-title"

export const Route = createFileRoute("/$accountId/app/meters")({
  head: titleHead("Meters"),
  component: () => <Page.App.Meters />,
  beforeLoad: ({ context }) =>
    requirePermission(context.queryClient, "meter.read"),
})
