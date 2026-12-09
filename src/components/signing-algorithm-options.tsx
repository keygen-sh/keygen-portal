import { SelectItem } from "@/components/ui/select"

import { useSigningAlgorithms } from "@/hooks/use-signing-algorithms"

// select items for the account's signing algorithms. algorithms without a
// key pair are disabled, since they can't be used until one is generated.
export default function SigningAlgorithmOptions() {
  const { options } = useSigningAlgorithms()

  return (
    <>
      {options.map((option) => (
        <SelectItem
          key={option.value}
          value={option.value}
          disabled={option.disabled}
        >
          {option.label}
          {option.disabled && " (no key pair)"}
        </SelectItem>
      ))}
    </>
  )
}
