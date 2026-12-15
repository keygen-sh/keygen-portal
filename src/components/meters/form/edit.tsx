import { useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useParams } from "@tanstack/react-router"

import * as Schemas from "@/schemas"
import { useGetMeter, useUpdateMeter } from "@/queries/meters"

import { toast } from "@/lib/toast"
import { pickDirtyValues } from "@/lib/utils"

import * as Forms from "@/components/forms"
import * as Meters from "@/components/meters"

interface EditMeterFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function EditMeterForm({
  open,
  onOpenChange,
}: EditMeterFormProps) {
  const { id } = useParams({ from: "/$accountId/app/meters/$id" })
  const { data: meter } = useGetMeter(id)

  const updateMeter = useUpdateMeter(meter?.id ?? "")

  const form = useForm<
    Schemas.Meters.UpdateFormValues,
    unknown,
    Schemas.Meters.UpdateValues
  >({
    resolver: zodResolver(Schemas.Meters.UpdateSchema),
    mode: "onChange",
    values: {
      consumptionStrategy: meter?.attributes.consumptionStrategy,
      overageStrategy: meter?.attributes.overageStrategy,
      limit: meter?.attributes.limit,
    },
    resetOptions: { keepDirtyValues: true },
  })

  const handleSubmit = useCallback(
    async (values: Schemas.Meters.UpdateValues) => {
      await updateMeter.mutateAsync(pickDirtyValues(form, values))
      toast({ message: "Meter updated", variant: "success" })
    },
    [form, updateMeter],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog open={open} onOpenChange={onOpenChange}>
        <Forms.Layout.Sheet
          title="Editing an existing meter"
          onSubmit={handleSubmit}
          errorMessage="Failed to update meter"
          isPending={updateMeter.isPending}
          submitLabel="Update"
        >
          <Forms.Section.Columns title="Attributes">
            <Forms.Section.Column>
              <Meters.Form.Fields
                schema="edit"
                include={["consumptionStrategy", "overageStrategy"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
            <Forms.Section.Column>
              <Meters.Form.Fields
                schema="edit"
                include={["limit"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
          </Forms.Section.Columns>
        </Forms.Layout.Sheet>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}
