import { toast } from "@/lib/toast"

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    toast({ message: "Copied to clipboard" })
    return true
  } catch (err) {
    console.error(err)
    toast({
      message: "Failed to copy",
      description: "Try again later",
      variant: "error",
    })
    return false
  }
}
