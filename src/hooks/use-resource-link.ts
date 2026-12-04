import { useLocation } from "@tanstack/react-router"

import type { NavigableResource } from "@/hooks/use-resource-navigate"

import * as keygen from "@/keygen"

export function useResourceLink() {
  const location = useLocation()

  return (resource: NavigableResource) => ({
    to: `/$accountId/app/${resource.type}/$id`,
    params: {
      accountId: keygen.config.id,
      id: resource.id,
    },
    state: { from: { pathname: location.pathname } },
  })
}
