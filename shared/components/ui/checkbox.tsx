"use client"

import * as React from "react"
import { cn } from "cn"
import { Check } from "lucide-react"
import { Checkbox as CheckboxPrimitive } from "radix-ui"

/** Round like the buttons and toggles, not the browser's square. */
function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer relative grid size-6 shrink-0 place-items-center rounded-full bg-field text-primary-foreground inset-ring-2 inset-ring-muted-foreground/40 transition-[background-color,box-shadow] duration-150 outline-none after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paint-ink aria-invalid:inset-ring-destructive data-[state=checked]:bg-primary data-[state=checked]:inset-ring-primary disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-items-center data-[state=checked]:animate-in data-[state=checked]:zoom-in-50 data-[state=checked]:duration-150 motion-reduce:animate-none"
      >
        <Check className="size-3.5" strokeWidth={3.5} aria-hidden="true" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
