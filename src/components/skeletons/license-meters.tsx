import { Skeleton } from "@/components/ui/skeleton"

import { cn } from "@/lib/utils"

const LICENSE_METER_SKELETON_ROWS = [
  ["w-48", "w-24"],
  ["w-36", "w-20"],
  ["w-44", "w-28"],
  ["w-40", "w-16"],
  ["w-48", "w-24"],
  ["w-32", "w-20"],
] as const

export default function LicenseMetersSkeleton() {
  return (
    <div className="divide-y divide-accent px-4">
      {LICENSE_METER_SKELETON_ROWS.map(([nameWidth, usageWidth], index) => (
        <div key={index} className="flex w-full justify-between py-4">
          <Skeleton className={cn("h-5 animate-none rounded-sm", nameWidth)} />
          <Skeleton className={cn("h-5 animate-none rounded-sm", usageWidth)} />
        </div>
      ))}
    </div>
  )
}
