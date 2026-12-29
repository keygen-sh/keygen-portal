import { useParams } from "@tanstack/react-router"

import { MeterView } from "@/types/meters"

import * as Motion from "@/components/motion"
import * as Page from "@/pages"

export default function Meters() {
  const { id } = useParams({ strict: false })

  const view = id ? MeterView.Details : MeterView.List

  const direction: 1 | -1 = view === MeterView.Details ? 1 : -1

  const key = view === MeterView.List ? "list" : `details-${id}`

  return (
    <Motion.Slide direction={direction} prerender>
      {view === MeterView.List ? (
        <Page.App.Meter.List key={key} />
      ) : (
        <Motion.Outlet key={key} />
      )}
    </Motion.Slide>
  )
}
