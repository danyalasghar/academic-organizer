import type * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "relative inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-full font-[350] whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        accent: "bg-badge-accent text-accent-text inset-shadow-[0_0.5px_0_0.5px] inset-shadow-accent-text/45",
        slate: "bg-badge-slate text-slate inset-shadow-[0_0.5px_0_0.5px] inset-shadow-slate/30",
        success: "bg-badge-success text-success inset-shadow-[0_0.5px_0_0.5px] inset-shadow-success/30",
        warning: "bg-badge-warning text-warning inset-shadow-[0_0.5px_0_0.5px] inset-shadow-warning/30",
        destructive: "bg-badge-destructive text-destructive inset-shadow-[0_0.5px_0_0.5px] inset-shadow-destructive/30",
        flat: "bg-white/10 text-foreground",
      },
      size: {
        xs: "text-xs px-2 py-0.25",
        sm: "text-sm px-2.75 py-0.5 tracking-normal",
        base: "text-base px-2.75 py-0.5 tracking-tight",
      },
    },
    defaultVariants: {
      variant: "accent",
      size: "sm",
    },
  }
)

export interface BadgeProps
  extends React.ComponentProps<"span">,
  VariantProps<typeof badgeVariants> { }

function Badge({
  className,
  variant = "accent",
  size,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    >
      {children}
    </span>
  )
}

export { Badge, badgeVariants }
