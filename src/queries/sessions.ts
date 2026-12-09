import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

import * as keygen from "@/keygen"

import { APIError } from "@/types/api"

export function useListSessions(params?: {
  cursor?: string | null
  pageSize?: number
}) {
  const query = useQuery({
    queryKey: ["sessions", { ...params }],
    queryFn: async () => {
      const response = await keygen.sessions.list({
        pageCursor: params?.cursor,
        pageSize: params?.pageSize,
      })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response
    },
  })

  return { ...query, data: query.data?.data ?? [], links: query.data?.links }
}

export function useRevokeSession() {
  const queryClient = useQueryClient()

  return useMutation<null, APIError, { id: string }>({
    mutationFn: async ({ id }) => {
      const response = await keygen.sessions.revoke({ id })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return null
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["sessions"] })
    },
  })
}
