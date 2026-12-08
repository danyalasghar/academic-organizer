"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export interface BlurMirrorEffectProps extends React.ComponentProps<"div"> {
    children?: React.ReactNode
    contentClassName?: string
    scale?: number
    blurAmount?: number
    brightness?: number
    saturate?: number
    translateX?: number
    translateY?: number
}

export function BlurMirrorEffect({
    children,
    className,
    contentClassName,
    scale = 0,
    blurAmount = 1,
    brightness = 0.6,
    saturate = 0.8,
    translateX = 0,
    translateY = 0,
    ...props
}: BlurMirrorEffectProps) {
    return (
        <div
            aria-hidden="true"
            inert={true}
            data-slot="blur-mirror-effect"
            className={cn(
                "pointer-events-none select-none absolute inset-0 -z-1 overflow-hidden",
                className
            )}
            {...props}
        >
            <div
                className={cn(
                    "absolute inset-0 pointer-events-none select-none overflow-hidden",
                    "origin-center opacity-38 backface-hidden",
                    contentClassName
                )}
                style={{
                    transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`,
                    filter: `blur(${blurAmount}px) brightness(${brightness}) saturate(${saturate})`,
                }}
            >
                {children}
            </div>
        </div>
    )
}
