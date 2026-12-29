import { useFormContext, useWatch } from "react-hook-form"

import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectValue,
} from "@/components/ui/select"
import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
} from "@/components/ui/form"

import { useListEntitlements } from "@/queries/entitlements"

import * as Schemas from "@/schemas"
import {
  MeterFormFieldDescriptions,
  MeterCreateFormFieldDescriptions,
  MeterEditFormFieldDescriptions,
  MeterConsumptionStrategy,
  MeterConsumptionStrategyLabels,
  MeterConsumptionStrategyDescriptions,
  MeterOverageStrategy,
  MeterOverageStrategyLabels,
  MeterOverageStrategyDescriptions,
} from "@/types/meters"
import { type FieldVariant } from "@/components/forms/field"

import * as Forms from "@/components/forms"
import * as Search from "@/components/search"
import NumberInput from "@/components/number-input"
import TooltipSelectItem from "@/components/tooltip-select-item"

type Descriptions = typeof MeterFormFieldDescriptions

interface MetersFormFieldsProps {
  include?: Schemas.Meters.FieldNames[]
  exclude?: Schemas.Meters.FieldNames[]
  autoFocus?: Schemas.Meters.FieldNames
  fieldVariant?: FieldVariant
  schema?: "create" | "edit"
}

const INCLUDE_DEFAULT_FIELDS: Schemas.Meters.FieldNames[] = [
  "entitlementId",
  "consumptionStrategy",
  "overageStrategy",
  "limit",
]

export default function MetersFormFields({
  include,
  exclude = [],
  autoFocus,
  fieldVariant = "row",
  schema,
}: MetersFormFieldsProps) {
  const descriptions =
    schema === "create"
      ? MeterCreateFormFieldDescriptions
      : schema === "edit"
        ? MeterEditFormFieldDescriptions
        : MeterFormFieldDescriptions

  const fields = include
    ? include
    : INCLUDE_DEFAULT_FIELDS.filter((field) => !exclude.includes(field))

  return (
    <>
      {fields.map((field) => {
        switch (field) {
          case "entitlementId":
            return (
              <EntitlementIdField
                key="entitlementId"
                autoFocus={autoFocus === "entitlementId"}
                fieldVariant={fieldVariant}
                descriptions={descriptions}
              />
            )
          case "consumptionStrategy":
            return (
              <ConsumptionStrategyField
                key="consumptionStrategy"
                autoFocus={autoFocus === "consumptionStrategy"}
                fieldVariant={fieldVariant}
                descriptions={descriptions}
              />
            )
          case "overageStrategy":
            return (
              <OverageStrategyField
                key="overageStrategy"
                autoFocus={autoFocus === "overageStrategy"}
                fieldVariant={fieldVariant}
                descriptions={descriptions}
              />
            )
          case "limit":
            return (
              <LimitField
                key="limit"
                autoFocus={autoFocus === "limit"}
                fieldVariant={fieldVariant}
                descriptions={descriptions}
              />
            )
          default:
            return null
        }
      })}
    </>
  )
}

function EntitlementIdField({
  autoFocus,
  fieldVariant = "row",
  descriptions,
}: {
  autoFocus?: boolean
  fieldVariant?: FieldVariant
  descriptions: Descriptions
}) {
  const form = useFormContext<Schemas.Meters.CreateValues>()

  const { data: entitlements = [], isLoading: entitlementsLoading } =
    useListEntitlements()

  if (entitlementsLoading) {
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
      name="entitlementId"
      render={({ field, fieldState }) => (
        <FormItem>
          <Forms.Field.Header
            label="Entitlement"
            variant={fieldVariant}
            tooltip={descriptions.entitlementId}
          >
            <FormControl>
              <Search.Select
                value={field.value}
                onChange={(value) => field.onChange(value ?? "")}
                options={entitlements}
                resource="entitlements"
                allowClear={false}
                invalid={!!fieldState.error}
                autoFocus={autoFocus}
              />
            </FormControl>
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function ConsumptionStrategyField({
  autoFocus,
  fieldVariant = "row",
  descriptions,
}: {
  autoFocus?: boolean
  fieldVariant?: FieldVariant
  descriptions: Descriptions
}) {
  const form = useFormContext<
    Schemas.Meters.CreateValues | Schemas.Meters.UpdateValues
  >()

  return (
    <FormField
      control={form.control}
      name="consumptionStrategy"
      render={({ field, fieldState }) => (
        <FormItem>
          <Forms.Field.Header
            label="Consumption strategy"
            variant={fieldVariant}
            tooltip={descriptions.consumptionStrategy}
          >
            <Select
              value={field.value ?? ""}
              onValueChange={(value) => field.onChange(value)}
            >
              <FormControl>
                <SelectTrigger
                  className="w-full"
                  data-invalid={!!fieldState.error}
                  autoFocus={autoFocus}
                >
                  <SelectValue placeholder="Select strategy..." />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {Object.values(MeterConsumptionStrategy).map((strategy) => (
                  <TooltipSelectItem
                    key={strategy}
                    value={strategy}
                    tooltip={MeterConsumptionStrategyDescriptions[strategy]}
                  >
                    {MeterConsumptionStrategyLabels[strategy]}
                  </TooltipSelectItem>
                ))}
              </SelectContent>
            </Select>
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function OverageStrategyField({
  autoFocus,
  fieldVariant = "row",
  descriptions,
}: {
  autoFocus?: boolean
  fieldVariant?: FieldVariant
  descriptions: Descriptions
}) {
  const form = useFormContext<
    Schemas.Meters.CreateValues | Schemas.Meters.UpdateValues
  >()

  return (
    <FormField
      control={form.control}
      name="overageStrategy"
      render={({ field, fieldState }) => (
        <FormItem>
          <Forms.Field.Header
            label="Overage strategy"
            variant={fieldVariant}
            tooltip={descriptions.overageStrategy}
          >
            <Select
              value={field.value ?? ""}
              onValueChange={(value) => field.onChange(value)}
            >
              <FormControl>
                <SelectTrigger
                  className="w-full"
                  data-invalid={!!fieldState.error}
                  autoFocus={autoFocus}
                >
                  <SelectValue placeholder="Select strategy..." />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {Object.values(MeterOverageStrategy).map((strategy) => (
                  <TooltipSelectItem
                    key={strategy}
                    value={strategy}
                    tooltip={MeterOverageStrategyDescriptions[strategy]}
                  >
                    {MeterOverageStrategyLabels[strategy]}
                  </TooltipSelectItem>
                ))}
              </SelectContent>
            </Select>
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function LimitField({
  autoFocus,
  fieldVariant = "row",
  descriptions,
}: {
  autoFocus?: boolean
  fieldVariant?: FieldVariant
  descriptions: Descriptions
}) {
  const form = useFormContext<
    Schemas.Meters.CreateValues | Schemas.Meters.UpdateValues
  >()
  const consumptionStrategy = useWatch({
    control: form.control,
    name: "consumptionStrategy",
  })
  const isRequired = consumptionStrategy === MeterConsumptionStrategy.Decrement

  return (
    <FormField
      control={form.control}
      name="limit"
      render={({ field }) => (
        <FormItem>
          <Forms.Field.Header
            label="Limit"
            variant={fieldVariant}
            tooltip={descriptions.limit}
            optional={!isRequired}
          >
            <FormControl>
              <NumberInput
                placeholder={isRequired ? "e.g. 100" : "Unlimited"}
                {...field}
                autoFocus={autoFocus}
              />
            </FormControl>
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
