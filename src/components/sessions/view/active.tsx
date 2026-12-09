import { useState } from "react"

import { ChevronRight } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

import { useLogout } from "@/queries/auth"
import { useListSessions, useRevokeSession } from "@/queries/sessions"

import { useCursors, cursorFromLink } from "@/hooks/use-cursors"

import { Session, SessionAttributeDescriptions } from "@/types/sessions"

import { cn } from "@/lib/utils"
import { toast } from "@/lib/toast"
import { isCurrentSession } from "@/lib/auth"

import * as Attribute from "@/components/attribute"
import { Notice } from "@/components/notice"
import Timestamp from "@/components/timestamp"
import Pagination from "@/components/pagination"
import ClipboardValue from "@/components/clipboard-value"
import ClipboardButton from "@/components/clipboard-button"
import ConfirmationModal from "@/components/confirmation-modal"

const PAGE_SIZE = 10

const REVOKE_SESSION_DESCRIPTION =
  "This permanently revokes the session. Any browser using it will immediately be signed out."

export default function ActiveSessions() {
  const [page, setPage] = useState(1)
  const { cursor, goToPage } = useCursors(page, setPage)

  const {
    data: sessions,
    links,
    isLoading,
    isFetching,
    isError,
  } = useListSessions({ cursor, pageSize: PAGE_SIZE })

  const revokeSession = useRevokeSession()
  const logout = useLogout()

  const [revoking, setRevoking] = useState<Session | null>(null)

  const nextCursor = cursorFromLink(links?.next)

  const handleRevoke = () => {
    if (!revoking) return

    if (isCurrentSession(revoking.id)) {
      logout.mutate()
      return
    }

    revokeSession.mutate(
      { id: revoking.id },
      {
        onSuccess: () => {
          setRevoking(null)
          toast({ message: "Session revoked", variant: "success" })
        },
        onError: () => {
          toast({ message: "Failed to revoke session", variant: "error" })
        },
      },
    )
  }

  return (
    <div className="h-fit overflow-hidden rounded border border-accent bg-background shadow-sm dark:border-none dark:bg-background-1">
      {isLoading ? (
        <div className="space-y-3 p-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : isError ? (
        <span className="block p-4 text-sm text-content-subdued">
          Cannot access sessions. Please try again later.
        </span>
      ) : sessions.length === 0 ? (
        <span className="block p-4 text-sm text-content-subdued">
          No active sessions.
        </span>
      ) : (
        <div className="flex flex-col">
          {sessions.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              onRevoke={setRevoking}
            />
          ))}
        </div>
      )}

      {(page > 1 || nextCursor) && (
        <div className="flex items-center justify-end gap-2 border-t border-accent p-3">
          <Pagination
            page={page}
            hasNext={!!nextCursor}
            onPageChange={(nextPage) => goToPage(nextPage, nextCursor)}
            isLoading={isFetching}
          />
        </div>
      )}

      <ConfirmationModal
        open={!!revoking}
        title="Revoke session"
        description={REVOKE_SESSION_DESCRIPTION}
        label="Revoke"
        variant="destructive"
        disabled={revokeSession.isPending || logout.isPending}
        onClose={() => setRevoking(null)}
        onConfirm={handleRevoke}
      >
        {revoking && isCurrentSession(revoking.id) && (
          <Notice variant="warning">
            <Notice.Description>
              You&apos;re currently signed in with this session, so revoking it
              will sign you out.
            </Notice.Description>
          </Notice>
        )}
      </ConfirmationModal>
    </div>
  )
}

interface SessionRowProps {
  session: Session
  onRevoke: (session: Session) => void
}

function SessionRow({ session, onRevoke }: SessionRowProps) {
  const [open, setOpen] = useState(false)
  const toggle = () => setOpen((current) => !current)

  const { ip, userAgent, expiry, lastUsed, created } = session.attributes

  return (
    <div
      onClick={toggle}
      className="flex cursor-pointer flex-col border-b border-accent p-3 transition-colors last:border-b-0 hover:bg-background-2"
    >
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="truncate font-mono text-sm text-content-loud">
              {ip}
            </span>
            {isCurrentSession(session.id) && (
              <Badge variant="success" className="px-1 text-xs">
                Current
              </Badge>
            )}
          </div>
          <span className="text-xs text-content-subdued">
            {lastUsed ? (
              <>
                Last used <Timestamp value={lastUsed} />
              </>
            ) : (
              <>
                Created <Timestamp value={created} />
              </>
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            toggle()
          }}
          className="flex size-5 shrink-0 items-center justify-center rounded-sm text-content-muted hover:text-content-normal"
        >
          <ChevronRight
            className={cn(
              "size-4 transition-transform duration-200",
              open && "rotate-90",
            )}
          />
        </button>
      </div>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-4 flex cursor-default flex-col gap-4"
        >
          <Attribute.Field
            label="ID"
            variant="none"
            value={<ClipboardButton value={session.id} className="w-fit" />}
          />
          <Attribute.Field
            label="IP"
            variant="none"
            value={
              <Attribute.Value
                type="raw"
                value={ip}
                tooltip={SessionAttributeDescriptions.ip}
              />
            }
          />
          <Attribute.Field
            label="User agent"
            variant={userAgent ? "stacking" : "none"}
            tooltip={SessionAttributeDescriptions.userAgent}
            value={
              userAgent ? (
                <ClipboardValue value={userAgent} />
              ) : (
                <Attribute.Value type="raw" value={null} />
              )
            }
          />
          <Attribute.Field
            label="Last used"
            variant="none"
            value={
              <Attribute.Value
                type="date"
                value={lastUsed}
                emptyLabel="Never"
                tooltip={SessionAttributeDescriptions.lastUsed}
              />
            }
          />
          <Attribute.Field
            label="Expiry"
            variant="none"
            value={
              <Attribute.Value
                type="date"
                value={expiry}
                tooltip={SessionAttributeDescriptions.expiry}
              />
            }
          />
          <Attribute.Field
            label="Created"
            variant="none"
            value={
              <Attribute.Value
                type="date"
                value={created}
                tooltip={SessionAttributeDescriptions.created}
              />
            }
          />
          <div className="flex justify-end">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => onRevoke(session)}
            >
              Revoke
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
