import { useFormContext } from "react-hook-form"

import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
} from "@/components/ui/form"

import { UserPermissions, UserDefaultPermissions } from "@/types/users"
import { LicensePermissions, LicenseDefaultPermissions } from "@/types/licenses"
import { type FieldVariant } from "@/components/forms/field"
import { AccountFormFieldDescriptions } from "@/types/accounts"

import * as Schemas from "@/schemas"

import * as Forms from "@/components/forms"
import PermissionSelect from "@/components/permission-select"
import SigningAlgorithmOptions from "@/components/signing-algorithm-options"

type FieldNames = Schemas.Account.FieldNames

interface SettingsFormFieldsProps {
  include?: FieldNames[]
  exclude?: FieldNames[]
  autoFocus?: FieldNames
  fieldVariant?: FieldVariant
}

const INCLUDE_DEFAULT_FIELDS: FieldNames[] = ["name", "slug"]

export default function SettingsFormFields({
  include,
  exclude = [],
  autoFocus,
  fieldVariant = "row",
}: SettingsFormFieldsProps) {
  const fields = include
    ? include
    : INCLUDE_DEFAULT_FIELDS.filter((field) => !exclude.includes(field))

  return (
    <>
      {fields.map((field) => {
        switch (field) {
          case "name":
            return (
              <AccountNameField
                key="name"
                autoFocus={autoFocus === "name"}
                fieldVariant={fieldVariant}
              />
            )
          case "slug":
            return (
              <AccountSlugField
                key="slug"
                autoFocus={autoFocus === "slug"}
                fieldVariant={fieldVariant}
              />
            )
          case "apiVersion":
            return (
              <ApiVersionField
                key="apiVersion"
                autoFocus={autoFocus === "apiVersion"}
                fieldVariant={fieldVariant}
              />
            )
          case "signatureAlgorithm":
            return (
              <SignatureAlgorithmField
                key="signatureAlgorithm"
                autoFocus={autoFocus === "signatureAlgorithm"}
                fieldVariant={fieldVariant}
              />
            )
          case "protected":
            return (
              <ProtectedField
                key="protected"
                autoFocus={autoFocus === "protected"}
                fieldVariant={fieldVariant}
              />
            )
          case "defaultLicensePermissions":
            return (
              <LicensePermissionsField
                key="defaultLicensePermissions"
                autoFocus={autoFocus === "defaultLicensePermissions"}
              />
            )
          case "defaultUserPermissions":
            return (
              <UserPermissionsField
                key="defaultUserPermissions"
                autoFocus={autoFocus === "defaultUserPermissions"}
              />
            )
          default:
            return null
        }
      })}
    </>
  )
}

function AccountNameField({
  autoFocus,
  fieldVariant = "row",
}: {
  autoFocus?: boolean
  fieldVariant?: FieldVariant
}) {
  const form = useFormContext<Schemas.Account.UpdateValues>()

  return (
    <FormField
      control={form.control}
      name="name"
      render={({ field }) => (
        <FormItem>
          <Forms.Field.Header
            label="Account name"
            variant={fieldVariant}
            tooltip={AccountFormFieldDescriptions.name}
          >
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ""}
                placeholder="Account name"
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

function AccountSlugField({
  autoFocus,
  fieldVariant = "row",
}: {
  autoFocus?: boolean
  fieldVariant?: FieldVariant
}) {
  const form = useFormContext<Schemas.Account.UpdateValues>()

  return (
    <FormField
      control={form.control}
      name="slug"
      render={({ field }) => (
        <FormItem>
          <Forms.Field.Header
            label="Account slug"
            variant={fieldVariant}
            tooltip={AccountFormFieldDescriptions.slug}
            tooltipVariant="destructive"
          >
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ""}
                placeholder="account-slug"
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

function ApiVersionField({
  autoFocus,
  fieldVariant = "row",
}: {
  autoFocus?: boolean
  fieldVariant?: FieldVariant
}) {
  const form = useFormContext<Schemas.Account.DeveloperValues>()

  return (
    <FormField
      control={form.control}
      name="apiVersion"
      render={({ field }) => (
        <FormItem>
          <Forms.Field.Header
            label="API Version"
            variant={fieldVariant}
            tooltip={AccountFormFieldDescriptions.apiVersion}
          >
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ""}
                placeholder="1.0"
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

function SignatureAlgorithmField({
  autoFocus,
  fieldVariant = "row",
}: {
  autoFocus?: boolean
  fieldVariant?: FieldVariant
}) {
  const form = useFormContext<Schemas.Account.DeveloperValues>()

  return (
    <FormField
      control={form.control}
      name="signatureAlgorithm"
      render={({ field, fieldState }) => (
        <FormItem>
          <Forms.Field.Header
            label="Signature algorithm"
            variant={fieldVariant}
            tooltip={AccountFormFieldDescriptions.signatureAlgorithm}
            tooltipVariant="destructive"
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
                  <SelectValue placeholder="Select algorithm..." />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SigningAlgorithmOptions />
              </SelectContent>
            </Select>
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function ProtectedField({
  autoFocus,
  fieldVariant = "row",
}: {
  autoFocus?: boolean
  fieldVariant?: FieldVariant
}) {
  const form = useFormContext<Schemas.Account.DeveloperValues>()

  return (
    <FormField
      control={form.control}
      name="protected"
      render={({ field }) => (
        <FormItem>
          <Forms.Field.Header
            label="Protected"
            variant={fieldVariant}
            tooltip={AccountFormFieldDescriptions.protected}
          >
            <FormControl>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={field.value ?? false}
                  onCheckedChange={field.onChange}
                  autoFocus={autoFocus}
                />
                <span className="text-sm text-content-muted">
                  Enable account protection
                </span>
              </div>
            </FormControl>
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

const LICENSE_PERMISSION_OPTIONS = LicensePermissions.map((permission) => ({
  label: permission,
  value: permission,
}))

const USER_PERMISSION_OPTIONS = UserPermissions.map((permission) => ({
  label: permission,
  value: permission,
}))

function LicensePermissionsField({ autoFocus }: { autoFocus?: boolean }) {
  const form = useFormContext<Schemas.Account.PermissionsValues>()

  return (
    <FormField
      control={form.control}
      name="defaultLicensePermissions"
      render={({ field }) => (
        <FormItem>
          <Forms.Field.Header
            label="License permissions"
            variant="stacking"
            tooltip={AccountFormFieldDescriptions.defaultLicensePermissions}
          >
            <PermissionSelect
              value={field.value}
              onChange={field.onChange}
              options={LICENSE_PERMISSION_OPTIONS}
              defaults={LicenseDefaultPermissions}
              includeWildcard
              autoFocus={autoFocus}
            />
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function UserPermissionsField({ autoFocus }: { autoFocus?: boolean }) {
  const form = useFormContext<Schemas.Account.PermissionsValues>()

  return (
    <FormField
      control={form.control}
      name="defaultUserPermissions"
      render={({ field }) => (
        <FormItem>
          <Forms.Field.Header
            label="User permissions"
            variant="stacking"
            tooltip={AccountFormFieldDescriptions.defaultUserPermissions}
          >
            <PermissionSelect
              value={field.value}
              onChange={field.onChange}
              options={USER_PERMISSION_OPTIONS}
              defaults={UserDefaultPermissions}
              includeWildcard
              autoFocus={autoFocus}
            />
          </Forms.Field.Header>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
