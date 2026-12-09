import { isCurrentSession } from "@/lib/auth"

import { Session } from "@/types/sessions"

const BASE_REVOCATION_DESCRIPTION =
  "This permanently revokes the session. Any browser using it will immediately be signed out. This cannot be undone."

export function revokeSessionDescription(
  session: Session | null | undefined,
): string {
  if (session && isCurrentSession(session.id)) {
    return `${BASE_REVOCATION_DESCRIPTION} You're currently signed in with this session, so revoking it will sign you out.`
  }

  return BASE_REVOCATION_DESCRIPTION
}
