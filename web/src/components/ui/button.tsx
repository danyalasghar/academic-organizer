import type * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"


const buttonVariants = cva(
  `group/button relative border-0 inset-ring overflow-hidden h-9 px-4 gap-1.5 inline-flex shrink-0 items-center justify-center rounded-lg cursor-pointer whitespace-nowrap select-none transform-gpu 
  text-base text-foreground tracking-tight 
  hover:brightness-110 active:brightness-92 active:text-foreground/80
  focus-visible:focus-ring focus-visible:brightness-110 
  disabled:pointer-events-none disabled:opacity-50`,
  {
    variants: {
      variant: {
        primary: "bg-button-primary inset-ring-white/5 inset-shadow-2xs inset-shadow-white/30",
        secondary: "bg-button-secondary inset-ring-white/2 inset-shadow-2xs inset-shadow-white/10",
        destructive: "bg-button-destructive inset-ring-white/5 inset-shadow-2xs inset-shadow-destructive/50",
        ghost: "bg-transparent inset-ring-0 hover:bg-white/10 text-foreground",
        link: "h-auto p-0 bg-transparent inset-ring-0 gap-1 underline-offset-4 hover:underline",
        dashed:
          "h-auto border-2 border-dashed border-border inset-ring-0 bg-card text-muted backdrop-blur-xs transition-colors hover:brightness-100 hover:border-white/30 hover:text-foreground",
      },
    },
    defaultVariants: {
      variant: "primary",
    },
  }
)

function Button({
  className,
  variant = "primary",
  children,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      data-slot="button"
      className={cn(buttonVariants({ variant, className }))}
      {...props}
    >
      {children}
    </button>
  )
}

export { Button, buttonVariants }
