import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

import { useEnvironment } from "@/hooks/use-environment"

import * as Schemas from "@/schemas"

import { APIError } from "@/types/api"
import { Meter, type MeterFilters } from "@/types/meters"

import * as keygen from "@/keygen"
import { diff } from "@/lib/utils"
import { invalidateLicenseMeters } from "@/queries/utils"

export type { MeterFilters }

export function useGetMeter(meterId: string) {
  const { code } = useEnvironment()

  return useQuery({
    queryKey: ["meters", meterId, { environment: code }],
    queryFn: async () => {
      const response = await keygen.meters.get({ id: meterId })

      if (!response.data) {
        throw new Error("Meter not found")
      }

      return response.data
    },
    enabled: !!meterId,
  })
}

export function useListMeters(
  params?: {
    cursor?: string | null
    pageSize?: number
    filters?: MeterFilters
  },
  options?: { enabled?: boolean },
) {
  const { code } = useEnvironment()

  const query = useQuery({
    queryKey: ["meters", { environment: code, ...params }],
    queryFn: async () => {
      const response = await keygen.meters.list({
        pageCursor: params?.cursor,
        pageSize: params?.pageSize,
        filters: params?.filters,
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

export function useCreateMeter() {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<Meter, APIError, Schemas.Meters.CreateValues>({
    mutationFn: async (values) => {
      const response = await keygen.meters.create({ values })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response.data
    },

    onSuccess: async (newMeter) => {
      if (!newMeter || !newMeter.id) return

      queryClient.setQueryData(
        ["meters", newMeter.id, { environment: code }],
        newMeter,
      )
      await queryClient.invalidateQueries({
        queryKey: ["meters", { environment: code }],
      })
      await invalidateLicenseMeters(queryClient)
    },
  })
}

export function useUpdateMeter(meterId: string) {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation<Meter, APIError, Schemas.Meters.UpdateValues>({
    mutationFn: (values) =>
      keygen.meters.get({ id: meterId }).then(async (response) => {
        if (response.errors) {
          throw new APIError(response.errors[0])
        }

        const current = response.data

        const changes = diff(
          current.attributes,
          values,
        ) as Schemas.Meters.UpdateValues
        if (Object.keys(changes).length === 0) return current

        const updateResponse = await keygen.meters.update({
          id: meterId,
          values: changes,
        })

        if (updateResponse.errors) {
          throw new APIError(updateResponse.errors[0])
        }

        return updateResponse.data
      }),

    onSuccess: async (updated) => {
      queryClient.setQueryData(
        ["meters", meterId, { environment: code }],
        updated,
      )
      await queryClient.invalidateQueries({
        queryKey: ["meters", { environment: code }],
      })
      await invalidateLicenseMeters(queryClient)
    },
  })
}

export function useRemoveMeter(meterId: string) {
  const queryClient = useQueryClient()
  const { code } = useEnvironment()

  return useMutation({
    mutationFn: () => keygen.meters.remove({ id: meterId }),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["meters", { environment: code }],
      })
      await invalidateLicenseMeters(queryClient)
      queryClient.removeQueries({
        queryKey: ["meters", meterId, { environment: code }],
      })
    },
  })
}
