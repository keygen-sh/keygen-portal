import { Button } from "@/components/ui/button"
import { Copy } from "lucide-react"
import { cn } from "@/lib/utils"
import { copyToClipboard } from "@/lib/clipboard"

interface ClipboardValueProps {
  value: string
  className?: string
  onCopy?: () => void
}

export default function ClipboardValue({
  value,
  className,
  onCopy,
}: ClipboardValueProps) {
  return (
    <div className="group relative">
      <pre
        className={cn(
          "overflow-auto rounded border border-accent bg-background-1 p-3 pr-12 font-mono text-xs break-all whitespace-pre-wrap text-content-muted",
          className,
        )}
      >
        {value}
      </pre>
      <Button
        variant="ghost"
        size="sm"
        className="absolute top-2 right-2 h-7"
        onClick={async () => {
          const copied = await copyToClipboard(value)
          if (copied) onCopy?.()
        }}
      >
        <Copy className="size-3" />
      </Button>
    </div>
  )
}
