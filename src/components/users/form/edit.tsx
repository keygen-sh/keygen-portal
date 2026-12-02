import { useCallback } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Separator } from "@/components/ui/separator"

import * as keygen from "@/keygen"

import * as Schemas from "@/schemas"
import { UserRole, InternalRoles } from "@/types/users"

import { useGetUser, useUpdateUser, useChangeUserGroup } from "@/queries/users"

import { toast } from "@/lib/toast"
import { pickDirtyValues } from "@/lib/utils"
import { recordToMetadataPairs } from "@/schemas/metadata"

import * as Forms from "@/components/forms"
import * as Permissions from "@/components/permissions"
import * as Users from "@/components/users"

interface EditUserFormProps {
  id: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function EditUserForm({
  id,
  open,
  onOpenChange,
}: EditUserFormProps) {
  const { data: user } = useGetUser(id)
  const updateUser = useUpdateUser(user?.id ?? "")
  const changeGroup = useChangeUserGroup()

  const form = useForm<
    Schemas.Users.UpdateFormValues,
    unknown,
    Schemas.Users.UpdateValues
  >({
    resolver: zodResolver(Schemas.Users.UpdateSchema),
    mode: "onChange",
    values: {
      email: user?.attributes.email ?? "",
      firstName: user?.attributes.firstName ?? null,
      lastName: user?.attributes.lastName ?? null,
      role: user?.attributes.role ?? UserRole.User,
      permissions: user?.attributes.permissions ?? null,
      groupId: user?.relationships.group?.data?.id ?? null,
      metadata: recordToMetadataPairs(user?.attributes.metadata),
    },
    resetOptions: { keepDirtyValues: true },
  })

  const role = useWatch({ control: form.control, name: "role" })
  const isInternal = role != null && InternalRoles.includes(role)

  const handleSubmit = useCallback(
    async (values: Schemas.Users.UpdateValues) => {
      const changes = pickDirtyValues(form, values)
      const currentGroupId = user?.relationships.group?.data?.id ?? null
      const newGroupId = changes.groupId ?? null

      if (changes.groupId !== undefined && newGroupId !== currentGroupId) {
        await changeGroup.mutateAsync({
          userId: user!.id,
          groupId: newGroupId,
        })
      }

      await updateUser.mutateAsync(changes)
      toast({ message: "User updated", variant: "success" })
    },
    [form, updateUser, changeGroup, user],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog
        open={open}
        onOpenChange={onOpenChange}
        size="fullscreen"
      >
        <Forms.Layout.Sheet
          title="Editing an existing user"
          onSubmit={handleSubmit}
          errorMessage="Failed to update user"
          isPending={updateUser.isPending}
          submitLabel="Update"
          size="fullscreen"
        >
          <Forms.Section.Columns title="Attributes">
            <Forms.Section.Column>
              <Users.Form.Fields
                schema="edit"
                include={["email", "firstName", "lastName"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
            <Forms.Section.Column>
              <Users.Form.Fields
                schema="edit"
                include={["password", "role"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
          </Forms.Section.Columns>

          <Separator className="my-8" />

          <Forms.Section.Columns>
            <Forms.Section.Column>
              {keygen.config.isCE ? (
                <Permissions.Upgrade />
              ) : (
                <Users.Form.Fields
                  schema="edit"
                  include={[isInternal ? "internalPermissions" : "permissions"]}
                  fieldVariant="stacking"
                />
              )}
            </Forms.Section.Column>
            <Forms.Section.Column>
              <Users.Form.Fields
                schema="edit"
                include={["metadata"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
          </Forms.Section.Columns>

          <Separator className="my-8" />

          <Forms.Section.Columns title="Relationships">
            <Forms.Section.Column>
              <Users.Form.Fields
                schema="edit"
                include={["groupId"]}
                fieldVariant="stacking"
              />
            </Forms.Section.Column>
          </Forms.Section.Columns>
        </Forms.Layout.Sheet>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}
