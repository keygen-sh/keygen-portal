import { FieldPath } from "react-hook-form"
import { z } from "zod"

import { CombineFormValues } from "@/types/forms"
import { MeterConsumptionStrategy, MeterOverageStrategy } from "@/types/meters"
import { NumberSchema } from "@/schemas/numbers"

const BaseShape = z.object({
  consumptionStrategy: z.nativeEnum(MeterConsumptionStrategy),
  overageStrategy: z.nativeEnum(MeterOverageStrategy),
  limit: NumberSchema.int().positive().nullable(),
})

const EntitlementRelationshipShape = z.object({
  entitlementId: z.string().min(1, "Entitlement is required"),
})

const CreateShape = BaseShape.merge(EntitlementRelationshipShape)
const UpdateShape = BaseShape.partial()

type AnyShape = typeof BaseShape | typeof CreateShape | typeof UpdateShape

const BaseRules = <S extends AnyShape>(schema: S): S =>
  (schema as typeof UpdateShape).superRefine((data, ctx) => {
    if (
      data.consumptionStrategy === MeterConsumptionStrategy.Decrement &&
      data.limit == null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Limit is required for a decrementing meter",
        path: ["limit"],
      })
    }
  }) as unknown as S

export const BaseSchema = BaseRules(BaseShape)
export const CreateSchema = BaseRules(CreateShape)
export const UpdateSchema = BaseRules(UpdateShape)

export type BaseFormValues = z.input<typeof BaseSchema>
export type CreateFormValues = z.input<typeof CreateSchema>
export type UpdateFormValues = z.input<typeof UpdateSchema>

export type BaseValues = z.output<typeof BaseSchema>
export type CreateValues = z.output<typeof CreateSchema>
export type UpdateValues = z.output<typeof UpdateSchema>
export type AllValues = CombineFormValues<
  BaseValues,
  CreateValues,
  UpdateValues
>

export type FieldNames = FieldPath<AllValues>
