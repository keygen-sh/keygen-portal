import { useCallback } from "react"
import { useForm, useFormContext } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectItem,
  SelectValue,
  SelectContent,
  SelectTrigger,
} from "@/components/ui/select"
import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
} from "@/components/ui/form"

import * as Schemas from "@/schemas"
import { useGetEntitlement } from "@/queries/entitlements"
import {
  useListLicenseMeters,
  useCreateLicenseConsumptions,
} from "@/queries/licenses"

import { LicenseMeter } from "@/types/meters"
import { ConsumptionFormFieldDescriptions } from "@/types/consumptions"

import { toast } from "@/lib/toast"
import { truncateId } from "@/lib/truncate"

import * as Forms from "@/components/forms"
import NumberInput from "@/components/number-input"

interface ConsumeLicenseFormProps {
  id: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function ConsumeLicenseForm({
  id,
  open,
  onOpenChange,
}: ConsumeLicenseFormProps) {
  const {
    data: meters,
    isLoading: metersLoading,
    isError: metersError,
  } = useListLicenseMeters(id, { limit: 100 }, { enabled: open })

  const form = useForm<
    Schemas.Consumptions.CreateFormValues,
    unknown,
    Schemas.Consumptions.CreateValues
  >({
    resolver: zodResolver(Schemas.Consumptions.CreateSchema),
    mode: "onChange",
    defaultValues: {
      meterId: "",
      amount: 1,
    },
  })
  const createLicenseConsumptions = useCreateLicenseConsumptions(id)

  const handleSubmit = useCallback(
    async (values: Schemas.Consumptions.CreateValues) => {
      await createLicenseConsumptions.mutateAsync([values])
      toast({
        message: "Consumption recorded",
        description: "Usage can take a moment to update.",
        variant: "success",
      })
    },
    [createLicenseConsumptions],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog open={open} onOpenChange={onOpenChange}>
        <Forms.Layout.Sheet
          title="Record consumption"
          onSubmit={handleSubmit}
          errorMessage="Failed to record consumption"
          isPending={createLicenseConsumptions.isPending}
          submitLabel="Record"
        >
          <Forms.Section.Columns>
            <Forms.Section.Column>
              <MeterField
                meters={meters}
                isLoading={metersLoading}
                isError={metersError}
              />
            </Forms.Section.Column>
            <Forms.Section.Column>
              <AmountField />
            </Forms.Section.Column>
          </Forms.Section.Columns>
        </Forms.Layout.Sheet>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}

function MeterField({
  meters,
  isLoading,
  isError,
}: {
  meters: LicenseMeter[]
  isLoading: boolean
  isError: boolean
}) {
  const form = useFormContext<Schemas.Consumptions.CreateValues>()

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-5 w-48 rounded-sm" />
        <Skeleton className="h-8 w-3/4" />
      </div>
    )
  }

  return (
    <FormField
      control={form.control}
      name="meterId"
      render={({ field, fieldState }) => (
        <FormItem>
          <Forms.Field.Header
            label="Meter"
            variant="stacking"
            tooltip={ConsumptionFormFieldDescriptions.meterId}
          >
            <Select
              value={field.value ?? ""}
              onValueChange={(value) => field.onChange(value)}
            >
              <FormControl>
                <SelectTrigger
                  className="w-full"
                  data-invalid={!!fieldState.error}
                >
                  <SelectValue placeholder="Select meter..." />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {isError ? (
                  <div className="px-2 py-1.5 text-sm text-destructive">
                    Failed to load meters.
                  </div>
                ) : meters.length > 0 ? (
                  meters.map((meter) => (
                    <SelectItem key={meter.id} value={meter.id}>
                      <MeterOptionLabel meter={meter} />
                    </SelectItem>
                  ))
                ) : (
                  <div className="px-2 py-1.5 text-sm text-content-subdued">
                    No meters attached to this license
                  </div>
                )}
              </SelectContent>
            </Select>
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function MeterOptionLabel({ meter }: { meter: LicenseMeter }) {
  const entitlementId = meter.relationships.entitlement?.data?.id || ""
  const { data: entitlement } = useGetEntitlement(entitlementId)

  return <>{entitlement?.attributes.name || truncateId(meter.id)}</>
}

function AmountField() {
  const form = useFormContext<Schemas.Consumptions.CreateValues>()

  return (
    <FormField
      control={form.control}
      name="amount"
      render={({ field }) => (
        <FormItem>
          <Forms.Field.Header
            label="Amount"
            variant="stacking"
            tooltip={ConsumptionFormFieldDescriptions.amount}
          >
            <FormControl>
              <NumberInput placeholder="e.g. 1" {...field} />
            </FormControl>
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
