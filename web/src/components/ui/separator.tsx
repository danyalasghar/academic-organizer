"use client"

import { Separator as SeparatorPrimitive } from "@base-ui/react/separator"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const separatorVariants = cva("shrink-0", {
  variants: {
    variant: {
      default:
        "bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch",
      text: [
        "flex items-center justify-center gap-3 text-sm leading-none text-muted select-none",
        "before:content-[''] before:flex-1 before:bg-border",
        "after:content-[''] after:flex-1 after:bg-border",
        "data-horizontal:w-full data-horizontal:flex-row data-horizontal:before:h-px data-horizontal:after:h-px",
        "data-vertical:self-stretch data-vertical:flex-col data-vertical:before:w-px data-vertical:after:w-px",
      ],
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

function Separator({
  className,
  orientation = "horizontal",
  variant,
  children,
  ...props
}: SeparatorPrimitive.Props & VariantProps<typeof separatorVariants>) {
  return (
    <SeparatorPrimitive
      data-slot="separator"
      data-variant={variant ?? "default"}
      orientation={orientation}
      className={cn(separatorVariants({ variant }), className)}
      {...props}
    >
      {children && (
        <span data-slot="separator-text" className="shrink-0 whitespace-nowrap">
          {children}
        </span>
      )}
    </SeparatorPrimitive>
  )
}

export { Separator, separatorVariants }
