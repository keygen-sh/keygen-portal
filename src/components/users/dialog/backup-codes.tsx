import { useState } from "react"

import { downloadBlob } from "@/lib/download"

import { Notice } from "@/components/notice"
import GuardModal from "@/components/guard-modal"
import ClipboardValue from "@/components/clipboard-value"

const BACKUP_CODES_FILENAME = "keygen-backup-codes.txt"

interface BackupCodesDialogProps {
  backupCodes: string[] | null
  onClose: () => void
}

export default function BackupCodesDialog({
  backupCodes,
  onClose,
}: BackupCodesDialogProps) {
  const [copied, setCopied] = useState(false)

  const content = backupCodes?.join("\n") ?? ""

  return (
    <GuardModal
      open={!!backupCodes}
      onOpenChange={(open) => {
        if (open) return

        setCopied(false)
        onClose()
      }}
      title="Save your backup codes"
      acknowledgment="I understand and/or I have downloaded or copied the backup codes."
      isAcknowledged={copied}
      action={{
        label: "Download codes",
        onClick: () =>
          downloadBlob(content, BACKUP_CODES_FILENAME, "text/plain"),
      }}
    >
      {backupCodes && (
        <div className="flex flex-col gap-6">
          <Notice>
            <Notice.Description>
              If you lose access to your authenticator app, you can sign in with
              one of these backup codes instead. Each code can only be used
              once.
            </Notice.Description>
          </Notice>

          <ClipboardValue
            value={content}
            className="sm:columns-2"
            onCopy={() => setCopied(true)}
          />

          <Notice variant="warning">
            <Notice.Description>
              Once this modal is closed, the backup codes cannot be shown again.
              Please download or copy the codes and store them in a safe
              location before continuing.
            </Notice.Description>
          </Notice>
        </div>
      )}
    </GuardModal>
  )
}
