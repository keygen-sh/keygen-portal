import { useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import * as Schemas from "@/schemas"
import { useCreateMeter } from "@/queries/meters"
import { useResourceNavigate } from "@/hooks/use-resource-navigate"

import { MeterConsumptionStrategy, MeterOverageStrategy } from "@/types/meters"

import { toast } from "@/lib/toast"

import * as Forms from "@/components/forms"
import * as Meters from "@/components/meters"

interface CreateMeterFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function CreateMeterForm({
  open,
  onOpenChange,
}: CreateMeterFormProps) {
  const form = useForm<
    Schemas.Meters.CreateFormValues,
    unknown,
    Schemas.Meters.CreateValues
  >({
    resolver: zodResolver(Schemas.Meters.CreateSchema),
    mode: "onChange",
    defaultValues: {
      entitlementId: "",
      consumptionStrategy: MeterConsumptionStrategy.Increment,
      overageStrategy: MeterOverageStrategy.NoOverage,
      limit: null,
    },
  })
  const createMeter = useCreateMeter()
  const navigateToResource = useResourceNavigate()

  const handleSubmit = useCallback(
    async (values: Schemas.Meters.CreateValues) => {
      const meter = await createMeter.mutateAsync(values)
      toast({ message: "Meter created", variant: "success" })
      await navigateToResource(meter)
    },
    [createMeter, navigateToResource],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog open={open} onOpenChange={onOpenChange}>
        <Forms.Layout.Wizard
          onSubmit={handleSubmit}
          isPending={createMeter.isPending}
          description="Creating a new meter"
          errorMessage="Failed to create meter"
        >
          <Forms.Section.Step
            crumb="Meter attributes"
            fields={[
              "entitlementId",
              "consumptionStrategy",
              "overageStrategy",
              "limit",
            ]}
          >
            <Forms.Section.Card title="Meter attributes">
              <Forms.Section.Columns>
                <Forms.Section.Column>
                  <Meters.Form.Fields
                    schema="create"
                    include={["entitlementId", "consumptionStrategy"]}
                    fieldVariant="stacking"
                  />
                </Forms.Section.Column>
                <Forms.Section.Column>
                  <Meters.Form.Fields
                    schema="create"
                    include={["limit", "overageStrategy"]}
                    fieldVariant="stacking"
                  />
                </Forms.Section.Column>
              </Forms.Section.Columns>
            </Forms.Section.Card>
          </Forms.Section.Step>
        </Forms.Layout.Wizard>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}
