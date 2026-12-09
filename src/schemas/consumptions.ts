import { FieldPath } from "react-hook-form"
import { z } from "zod"

import { CombineFormValues } from "@/types/forms"
import { NumberSchema } from "@/schemas/numbers"

const BaseShape = z.object({
  meterId: z.string().min(1, "Meter is required"),
  amount: NumberSchema.int("Amount must be a whole number")
    .min(1, "Amount must be at least 1")
    .max(2147483647, "Amount must be at most 2147483647"),
})

const BaseRules = <S extends typeof BaseShape>(schema: S): S => {
  return schema
}

export const BaseSchema = BaseRules(BaseShape)
export const CreateSchema = BaseSchema

export type BaseFormValues = z.input<typeof BaseSchema>
export type CreateFormValues = z.input<typeof CreateSchema>

export type BaseValues = z.output<typeof BaseSchema>
export type CreateValues = z.output<typeof CreateSchema>
export type AllValues = CombineFormValues<BaseValues, CreateValues, BaseValues>

export type FieldNames = FieldPath<AllValues>
