import { useCallback } from "react"
import { useForm } from "react-hook-form"

import * as Schemas from "@/schemas"

import { DEFAULT_SIGNING_ALGORITHM } from "@/types/files"

import { useGetAccount, useUpdateAccount } from "@/queries/accounts"

import { toast } from "@/lib/toast"
import { pickDirtyValues } from "@/lib/utils"

import * as Forms from "@/components/forms"
import * as Account from "@/components/account"

interface DeveloperFormProps {
  title?: string
  onClose?: () => void
}

export default function DeveloperForm({ title, onClose }: DeveloperFormProps) {
  const { data: account } = useGetAccount()
  const updateAccount = useUpdateAccount()

  const form = useForm<Schemas.Account.DeveloperValues>({
    mode: "onChange",
    values: {
      apiVersion: account?.attributes.apiVersion ?? "",
      signatureAlgorithm:
        account?.attributes.signatureAlgorithm ?? DEFAULT_SIGNING_ALGORITHM,
      protected: account?.attributes.protected ?? false,
    },
    resetOptions: { keepDirtyValues: true },
  })

  const handleSubmit = useCallback(
    async (values: Schemas.Account.DeveloperValues) => {
      await updateAccount.mutateAsync(pickDirtyValues(form, values))
      toast({ message: "Developer settings updated", variant: "success" })
    },
    [form, updateAccount],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Page>
        <Forms.Layout.Sheet
          title={title}
          onSubmit={handleSubmit}
          errorMessage="Failed to update developer settings"
          isPending={updateAccount.isPending}
          submitLabel="Save"
          onClose={onClose}
          inline
        >
          <div className="space-y-4">
            <Account.Form.Fields
              include={["apiVersion", "signatureAlgorithm", "protected"]}
              fieldVariant="stacking"
            />
          </div>
        </Forms.Layout.Sheet>
      </Forms.Container.Page>
    </Forms.Provider>
  )
}
