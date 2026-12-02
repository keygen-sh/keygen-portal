import { useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import * as Schemas from "@/schemas"
import { Environment } from "@/types/environments"

import { useUpdateEnvironment } from "@/queries/environments"

import { toast } from "@/lib/toast"
import { pickDirtyValues } from "@/lib/utils"

import * as Forms from "@/components/forms"
import * as Environments from "@/components/environments"
import DocumentationLink from "@/components/documentation-link"

interface EditEnvironmentFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  environment: Environment
}

export default function EditEnvironmentForm({
  open,
  onOpenChange,
  environment,
}: EditEnvironmentFormProps) {
  const updateEnvironment = useUpdateEnvironment(environment.id)

  const form = useForm<
    Schemas.Environments.UpdateFormValues,
    unknown,
    Schemas.Environments.UpdateValues
  >({
    resolver: zodResolver(Schemas.Environments.UpdateSchema),
    mode: "onChange",
    values: {
      name: environment.attributes.name,
      code: environment.attributes.code,
    },
    resetOptions: { keepDirtyValues: true },
  })

  const handleSubmit = useCallback(
    async (values: Schemas.Environments.UpdateValues) => {
      await updateEnvironment.mutateAsync(pickDirtyValues(form, values))
      toast({ message: "Environment updated", variant: "success" })
    },
    [form, updateEnvironment],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog
        open={open}
        onOpenChange={onOpenChange}
        disableOverlay
      >
        <Forms.Layout.Sheet
          title="Editing an existing environment"
          onSubmit={handleSubmit}
          errorMessage="Failed to update environment"
          isPending={updateEnvironment.isPending}
          submitLabel="Update"
        >
          <Forms.Section.Columns title="Attributes">
            <Forms.Section.Column>
              <Environments.Form.Fields
                schema="edit"
                include={["name", "code"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
          </Forms.Section.Columns>

          <DocumentationLink page="environments" className="mx-0" />
        </Forms.Layout.Sheet>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}
