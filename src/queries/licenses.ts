import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

import { useEnvironment } from "@/hooks/use-environment"

import * as Schemas from "@/schemas"

import { APIError } from "@/types/api"
import { Consumption } from "@/types/consumptions"
import { Encoding, TtlMode, DEFAULT_SIGNING_ALGORITHM } from "@/types/files"
import {
  License,
  LicenseFile,
  type LicenseFilters,
  type LicenseValidation,
} from "@/types/licenses"

import * as keygen from "@/keygen"
import { diff } from "@/lib/utils"
import {
  normalizeLicenseLimits,
  normalizeLicensePermissions,
} from "@/lib/licenses"

export type { LicenseFilters }

export function useGetLicense(licenseId: string) {
  const { code } = useEnvironment()

  return useQuery({
    queryKey: ["licenses", licenseId, { environment: code }],
    queryFn: async () => {
      const response = await keygen.licenses.get({ id: licenseId })

      if (!response.data) {
        throw new Error("License not found")
      }

      return response.data
    },
    enabled: !!licenseId,
  })
}

export function useListLicenses(
  params?: {
    cursor?: string | null
    pageSize?: number
    filters?: LicenseFilters
    environment?: string | null
  },
  options?: { enabled?: boolean },
) {
  const { code } = useEnvironment()
  const environment =
    params?.environment !== undefined ? params.environment : code

  const query = useQuery({
    queryKey: ["licenses", { environment: code, ...params }],
    queryFn: async () => {
      const response = await keygen.licenses.list({
        pageCursor: params?.cursor,
        pageSize: params?.pageSize,
        filters: params?.filters,
        environment,
      })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response
    },
    enabled: options?.enabled,
  })

  return {
    ...query,
    data: query.data?.data ?? [],
    links: query.data?.links,
  }
}

export function useCreateLicense() {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<License, APIError, Schemas.Licenses.CreateValues>({
    mutationFn: async (values) => {
      const response = await keygen.licenses.create(values, {
        environment: code,
      })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response.data
    },

    onSuccess: async (newLicense) => {
      queryClient.setQueryData(
        ["licenses", newLicense.id, { environment: code }],
        newLicense,
      )
      await queryClient.invalidateQueries({
        queryKey: ["licenses", { environment: code }],
      })
    },
  })
}

export function useUpdateLicense(licenseId: string) {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<License, APIError, Schemas.Licenses.UpdateValues>({
    mutationFn: (values) =>
      keygen.licenses.get({ id: licenseId }).then(async (response) => {
        if (response.errors) {
          throw new APIError(response.errors[0])
        }

        const current = response.data
        const currentPolicyId = current.relationships.policy?.data?.id
        const currentPolicy = currentPolicyId
          ? (await keygen.policies.get({ id: currentPolicyId })).data
          : undefined

        const {
          policyId,
          groupId,
          ownerId,
          entitlements,
          users,
          ...attributes
        } = values
        void policyId
        void groupId
        void ownerId
        void entitlements
        void users

        const changes = diff(
          {
            ...current.attributes,
            ...normalizeLicenseLimits(current, currentPolicy),
            permissions: normalizeLicensePermissions(
              current.attributes.permissions,
            ),
          },
          attributes as Partial<typeof current.attributes>,
        ) as Schemas.Licenses.UpdateValues
        if (Object.keys(changes).length === 0) return current

        const updateResponse = await keygen.licenses.update({
          id: licenseId,
          values: changes,
        })

        if (updateResponse.errors) {
          throw new APIError(updateResponse.errors[0])
        }

        return updateResponse.data
      }),

    onSuccess: async (updated) => {
      queryClient.setQueryData(
        ["licenses", licenseId, { environment: code }],
        updated,
      )
      await queryClient.invalidateQueries({
        queryKey: ["licenses", { environment: code }],
      })
    },
  })
}

export function useChangeLicenseOwner() {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<
    License,
    APIError,
    { licenseId: string; ownerId: string | null }
  >({
    mutationFn: async ({ licenseId, ownerId }) => {
      const response = await keygen.licenses.changeOwner({
        id: licenseId,
        ownerId,
      })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response.data
    },

    onSuccess: async (updated) => {
      queryClient.setQueryData(
        ["licenses", updated.id, { environment: code }],
        updated,
      )
      await queryClient.invalidateQueries({
        queryKey: ["licenses", { environment: code }],
      })
      await queryClient.invalidateQueries({
        queryKey: ["licenses", updated.id, "users", { environment: code }],
      })
    },
  })
}

export function useChangeLicensePolicy() {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<
    License,
    APIError,
    { licenseId: string; policyId: string }
  >({
    mutationFn: async ({ licenseId, policyId }) => {
      const response = await keygen.licenses.changePolicy({
        id: licenseId,
        policyId,
      })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response.data
    },

    onSuccess: async (updated) => {
      queryClient.setQueryData(
        ["licenses", updated.id, { environment: code }],
        updated,
      )
      await queryClient.invalidateQueries({
        queryKey: ["licenses", { environment: code }],
      })

      await queryClient.invalidateQueries({
        queryKey: [
          "licenses",
          updated.id,
          "entitlements",
          { environment: code },
        ],
      })
      await queryClient.invalidateQueries({
        queryKey: ["licenses", updated.id, "meters", { environment: code }],
      })
    },
  })
}

export function useChangeLicenseGroup() {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<
    License,
    APIError,
    { licenseId: string; groupId: string | null }
  >({
    mutationFn: async ({ licenseId, groupId }) => {
      const response = await keygen.licenses.changeGroup({
        id: licenseId,
        groupId,
      })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response.data
    },

    onSuccess: async (updated) => {
      queryClient.setQueryData(
        ["licenses", updated.id, { environment: code }],
        updated,
      )
      await queryClient.invalidateQueries({
        queryKey: ["licenses", { environment: code }],
      })
    },
  })
}

export function useRemoveLicense(licenseId: string) {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation({
    mutationFn: () => keygen.licenses.remove({ id: licenseId }),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["licenses", { environment: code }],
      })
      queryClient.removeQueries({
        queryKey: ["licenses", licenseId, { environment: code }],
      })
    },
  })
}

export function useSuspendLicense(licenseId: string) {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<License, APIError>({
    mutationFn: () =>
      keygen.licenses
        .suspend({ id: licenseId })
        .then((response) => response.data as License),

    onSuccess: async (updated) => {
      queryClient.setQueryData(
        ["licenses", licenseId, { environment: code }],
        updated,
      )
      await queryClient.invalidateQueries({
        queryKey: ["licenses", { environment: code }],
      })
    },
  })
}

export function useReinstateLicense(licenseId: string) {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<License, APIError>({
    mutationFn: () =>
      keygen.licenses
        .reinstate({ id: licenseId })
        .then((response) => response.data as License),

    onSuccess: async (updated) => {
      queryClient.setQueryData(
        ["licenses", licenseId, { environment: code }],
        updated,
      )
      await queryClient.invalidateQueries({
        queryKey: ["licenses", { environment: code }],
      })
    },
  })
}

export function useRenewLicense(licenseId: string) {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<License, APIError>({
    mutationFn: () => {
      return keygen.licenses.renew({ id: licenseId }).then((response) => {
        if (response.errors) {
          throw new APIError(response.errors[0])
        }

        return response.data
      })
    },

    onSuccess: async (updated) => {
      queryClient.setQueryData(
        ["licenses", licenseId, { environment: code }],
        updated,
      )
      await queryClient.invalidateQueries({
        queryKey: ["licenses", { environment: code }],
      })
    },
  })
}

export function useCheckInLicense(licenseId: string) {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<License, APIError>({
    mutationFn: () => {
      return keygen.licenses.checkIn({ id: licenseId }).then((response) => {
        if (response.errors) {
          throw new APIError(response.errors[0])
        }

        return response.data
      })
    },

    onSuccess: async (updated) => {
      queryClient.setQueryData(
        ["licenses", licenseId, { environment: code }],
        updated,
      )
      await queryClient.invalidateQueries({
        queryKey: ["licenses", { environment: code }],
      })
    },
  })
}

export function useCheckOutLicense(licenseId: string) {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<LicenseFile, APIError, Schemas.Licenses.CheckOutValues>({
    mutationFn: (values) => {
      const include = values.include.length > 0 ? values.include : undefined

      const ttl =
        values.ttlMode === TtlMode.Default
          ? undefined
          : values.ttlMode === TtlMode.None
            ? null
            : values.ttl

      const encoding = values.encryptEnabled
        ? Encoding.Aes256Gcm
        : Encoding.Base64
      const algorithm = `${encoding}+${values.algorithm ?? DEFAULT_SIGNING_ALGORITHM}`

      return keygen.licenses
        .checkOut({ id: licenseId, include, ttl, algorithm })
        .then((response) => response.data as LicenseFile)
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["licenses", licenseId, { environment: code }],
      })
    },
  })
}

export function useResetUsageLicense(licenseId: string) {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<License, APIError>({
    mutationFn: () =>
      keygen.licenses
        .resetUsage({ id: licenseId })
        .then((response) => response.data as License),

    onSuccess: async (updated) => {
      queryClient.setQueryData(
        ["licenses", licenseId, { environment: code }],
        updated,
      )
      await queryClient.invalidateQueries({
        queryKey: ["licenses", { environment: code }],
      })
    },
  })
}

export function useListLicenseEntitlements(
  licenseId: string,
  params?: {
    limit?: number
    cursor?: string | null
    pageSize?: number
  },
  options?: { enabled?: boolean },
) {
  const { code } = useEnvironment()

  const query = useQuery({
    queryKey: [
      "licenses",
      licenseId,
      "entitlements",
      { environment: code, ...params },
    ],
    queryFn: async () => {
      const response = await keygen.licenses.listEntitlements({
        licenseId,
        limit: params?.limit,
        pageCursor: params?.cursor,
        pageSize: params?.pageSize,
      })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response
    },
    enabled: !!licenseId && (options?.enabled ?? true),
  })

  return {
    ...query,
    data: query.data?.data ?? [],
    links: query.data?.links,
  }
}

export function useAttachLicenseEntitlements() {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<
    null,
    APIError,
    { licenseId: string; entitlementIds: string[] }
  >({
    mutationFn: ({ licenseId, entitlementIds }) =>
      keygen.licenses.attachEntitlements({ licenseId, entitlementIds }),

    onSuccess: async (_, { licenseId }) => {
      await queryClient.invalidateQueries({
        queryKey: [
          "licenses",
          licenseId,
          "entitlements",
          { environment: code },
        ],
      })
      await queryClient.invalidateQueries({
        queryKey: ["licenses", licenseId, "meters", { environment: code }],
      })
      await queryClient.invalidateQueries({
        queryKey: ["licenses", licenseId, { environment: code }],
      })
    },
  })
}

export function useDetachLicenseEntitlements() {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<
    null,
    APIError,
    { licenseId: string; entitlementIds: string[] }
  >({
    mutationFn: ({ licenseId, entitlementIds }) =>
      keygen.licenses.detachEntitlements({ licenseId, entitlementIds }),

    onSuccess: async (_, { licenseId }) => {
      await queryClient.invalidateQueries({
        queryKey: [
          "licenses",
          licenseId,
          "entitlements",
          { environment: code },
        ],
      })
      await queryClient.invalidateQueries({
        queryKey: ["licenses", licenseId, "meters", { environment: code }],
      })
      await queryClient.invalidateQueries({
        queryKey: ["licenses", licenseId, { environment: code }],
      })
    },
  })
}

export function useListLicenseMeters(
  licenseId: string,
  params?: {
    limit?: number
    cursor?: string | null
    pageSize?: number
  },
  options?: { enabled?: boolean },
) {
  const { code } = useEnvironment()

  const query = useQuery({
    queryKey: [
      "licenses",
      licenseId,
      "meters",
      { environment: code, ...params },
    ],
    queryFn: async () => {
      const response = await keygen.licenses.listMeters({
        licenseId,
        limit: params?.limit,
        pageCursor: params?.cursor,
        pageSize: params?.pageSize,
      })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response
    },
    enabled: !!licenseId && (options?.enabled ?? true),
  })

  return {
    ...query,
    data: query.data?.data ?? [],
    links: query.data?.links,
  }
}

export function useListLicenseConsumptions(
  licenseId: string,
  params?: {
    cursor?: string | null
    pageSize?: number
  },
  options?: { enabled?: boolean },
) {
  const { code } = useEnvironment()

  const query = useQuery({
    queryKey: [
      "licenses",
      licenseId,
      "consumptions",
      { environment: code, ...params },
    ],
    queryFn: async () => {
      const response = await keygen.licenses.listConsumptions({
        licenseId,
        pageCursor: params?.cursor,
        pageSize: params?.pageSize,
      })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response
    },
    enabled: !!licenseId && (options?.enabled ?? true),
  })

  return {
    ...query,
    data: query.data?.data ?? [],
    links: query.data?.links,
  }
}

export function useCreateLicenseConsumptions(licenseId: string) {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<
    Consumption[],
    APIError,
    Schemas.Consumptions.CreateValues[]
  >({
    mutationFn: async (values) => {
      const response = await keygen.licenses.createConsumptions({
        licenseId,
        values,
      })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response.data
    },

    onSuccess: async () => {
      const laggingQueryKeys = [
        ["licenses", licenseId, "meters", { environment: code }],
        ["licenses", licenseId, "consumptions", { environment: code }],
      ]

      for (const queryKey of laggingQueryKeys) {
        await queryClient.invalidateQueries({ queryKey })
        await queryClient.invalidateQueries({ queryKey, refetchType: "none" })
      }
    },
  })
}

export function useListLicenseUsers(
  licenseId: string,
  params?: { limit?: number },
) {
  const { code } = useEnvironment()

  return useQuery({
    queryKey: [
      "licenses",
      licenseId,
      "users",
      { environment: code, ...params },
    ],
    queryFn: () =>
      keygen.licenses
        .listUsers({ licenseId, limit: params?.limit })
        .then((response) => response.data ?? []),
    enabled: !!licenseId,
  })
}

export function useAttachLicenseUsers() {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<null, APIError, { licenseId: string; userIds: string[] }>({
    mutationFn: ({ licenseId, userIds }) =>
      keygen.licenses.attachUsers({ licenseId, userIds }),

    onSuccess: async (_, { licenseId }) => {
      await queryClient.invalidateQueries({
        queryKey: ["licenses", licenseId, "users", { environment: code }],
      })
      await queryClient.invalidateQueries({
        queryKey: ["licenses", licenseId, { environment: code }],
      })
    },
  })
}

export function useDetachLicenseUsers() {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<null, APIError, { licenseId: string; userIds: string[] }>({
    mutationFn: ({ licenseId, userIds }) =>
      keygen.licenses.detachUsers({ licenseId, userIds }),

    onSuccess: async (_, { licenseId }) => {
      await queryClient.invalidateQueries({
        queryKey: ["licenses", licenseId, "users", { environment: code }],
      })
      await queryClient.invalidateQueries({
        queryKey: ["licenses", licenseId, { environment: code }],
      })
    },
  })
}

export function useValidateLicenseKey() {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<LicenseValidation, APIError, { key: string }>({
    mutationFn: async ({ key }) => {
      const response = await keygen.licenses.validateKey({
        key,
        environment: code,
      })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      if (!response.meta) {
        throw new APIError({
          title: "Validation failed",
          detail: "The API did not return a validation result.",
        })
      }

      return { license: response.data ?? null, meta: response.meta }
    },

    onSuccess: async ({ license }) => {
      if (!license) return

      await queryClient.invalidateQueries({
        queryKey: ["licenses"],
      })
    },
  })
}
