"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export type GrainBlendMode =
    | "soft-light"
    | "overlay"
    | "hard-light"
    | "luminosity"
    | "normal"

export interface GrainEffectProps extends React.ComponentProps<"div"> {
    opacity?: number
    grainSize?: number
    contrast?: number
    stone?: number
    blendMode?: GrainBlendMode
    seed?: number
    tileSize?: number
}

const MAX_CACHE_ENTRIES = 24
const tileCache = new Map<string, string>()

function mulberry32(seed: number) {
    let a = seed >>> 0
    return () => {
        a |= 0
        a = (a + 0x6d2b79f5) | 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

function createPeriodicGrid(period: number, rand: () => number): Float32Array {
    const grid = new Float32Array(period * period)
    for (let i = 0; i < grid.length; i++) {
        grid[i] = rand() - rand()
    }
    return grid
}

function samplePeriodicSmooth(
    grid: Float32Array,
    period: number,
    u: number,
    v: number
): number {
    const gx = u * period
    const gy = v * period
    const x0 = Math.floor(gx) % period
    const y0 = Math.floor(gy) % period
    const x1 = (x0 + 1) % period
    const y1 = (y0 + 1) % period

    const tx = gx - Math.floor(gx)
    const ty = gy - Math.floor(gy)
    const sx = tx * tx * (3 - 2 * tx)
    const sy = ty * ty * (3 - 2 * ty)

    const c00 = grid[y0 * period + x0]
    const c10 = grid[y0 * period + x1]
    const c01 = grid[y1 * period + x0]
    const c11 = grid[y1 * period + x1]

    const nx0 = c00 + (c10 - c00) * sx
    const nx1 = c01 + (c11 - c01) * sx
    return nx0 + (nx1 - nx0) * sy
}

function samplePeriodicNearest(
    grid: Float32Array,
    period: number,
    u: number,
    v: number
): number {
    const x = Math.floor(u * period) % period
    const y = Math.floor(v * period) % period
    return grid[y * period + x]
}

function generateStoneGrainTile(
    tileSize: number,
    dpr: number,
    grainSize: number,
    contrast: number,
    stone: number,
    seed: number
): string {
    const clampedDpr = Math.min(Math.max(dpr, 1), 3)
    const clampedTile = Math.min(Math.max(Math.round(tileSize), 64), 512)
    const clampedGrain = Math.min(Math.max(grainSize, 0.5), 8)
    const clampedContrast = Math.min(Math.max(contrast, 0.05), 3)
    const clampedStone = Math.min(Math.max(stone, 0), 1)

    const cacheKey = `${clampedTile}|${clampedDpr.toFixed(2)}|${clampedGrain}|${clampedContrast}|${clampedStone}|${seed}`
    const cached = tileCache.get(cacheKey)
    if (cached) return cached

    const physicalSize = Math.round(clampedTile * clampedDpr)
    const canvas = document.createElement("canvas")
    canvas.width = physicalSize
    canvas.height = physicalSize

    const ctx = canvas.getContext("2d")
    if (!ctx) return ""

    const rand = mulberry32(seed)

    const finePeriod = Math.max(16, Math.round(physicalSize / clampedGrain))
    const fineGrid = createPeriodicGrid(finePeriod, rand)

    const hasStone = clampedStone > 0
    const medPeriod = hasStone ? Math.max(8, Math.round(finePeriod / 3)) : 0
    const coarsePeriod = hasStone ? Math.max(4, Math.round(finePeriod / 8)) : 0
    const medGrid = hasStone ? createPeriodicGrid(medPeriod, rand) : null
    const coarseGrid = hasStone ? createPeriodicGrid(coarsePeriod, rand) : null

    const totalPixels = physicalSize * physicalSize
    const buffer = new Float32Array(totalPixels)
    let sum = 0

    const invSize = 1 / physicalSize
    const useDirectFine = finePeriod === physicalSize

    for (let y = 0; y < physicalSize; y++) {
        const v = y * invSize
        const rowOffset = y * physicalSize

        for (let x = 0; x < physicalSize; x++) {
            const u = x * invSize
            const fine = useDirectFine
                ? fineGrid[rowOffset + x]
                : samplePeriodicNearest(fineGrid, finePeriod, u, v)

            let value = fine
            if (hasStone && medGrid && coarseGrid) {
                const med = samplePeriodicSmooth(medGrid, medPeriod, u, v)
                const coarse = samplePeriodicSmooth(coarseGrid, coarsePeriod, u, v)
                const mineral = med * 0.65 + coarse * 0.35
                value = fine * (1 - clampedStone * 0.45) + mineral * (clampedStone * 0.65)
            }

            buffer[rowOffset + x] = value
            sum += value
        }
    }

    const mean = sum / totalPixels
    const amplitude = 110 * clampedContrast

    const imageData = ctx.createImageData(physicalSize, physicalSize)
    const data = imageData.data

    for (let i = 0; i < totalPixels; i++) {
        const lum = Math.max(0, Math.min(255, Math.round(128 + (buffer[i] - mean) * amplitude)))
        const idx = i * 4
        data[idx] = lum
        data[idx + 1] = lum
        data[idx + 2] = lum
        data[idx + 3] = 255
    }

    ctx.putImageData(imageData, 0, 0)
    const dataUrl = canvas.toDataURL("image/png")

    if (tileCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = tileCache.keys().next().value
        if (oldestKey !== undefined) {
            tileCache.delete(oldestKey)
        }
    }
    tileCache.set(cacheKey, dataUrl)

    return dataUrl
}

function subscribeDpr(callback: () => void) {
    let mediaQuery: MediaQueryList | null = null

    const listen = () => {
        if (mediaQuery) {
            mediaQuery.removeEventListener("change", onChange)
        }
        const dpr = window.devicePixelRatio || 1
        mediaQuery = window.matchMedia(`(resolution: ${dpr}dppx)`)
        mediaQuery.addEventListener("change", onChange)
    }

    const onChange = () => {
        listen()
        callback()
    }

    listen()

    return () => {
        if (mediaQuery) {
            mediaQuery.removeEventListener("change", onChange)
        }
    }
}

function getClientDpr(): number {
    return window.devicePixelRatio || 1
}

function getServerDpr(): null {
    return null
}

function useDevicePixelRatio(): number | null {
    return React.useSyncExternalStore(subscribeDpr, getClientDpr, getServerDpr)
}

export function GrainEffect({
    opacity = 0.24,
    grainSize = 1,
    contrast = 0.9,
    stone = 0.4,
    blendMode = "soft-light",
    seed = 1337,
    tileSize = 256,
    className,
    style,
    ...props
}: GrainEffectProps) {
    const dpr = useDevicePixelRatio()

    const tileUrl = React.useMemo(() => {
        if (dpr === null || typeof document === "undefined") return ""
        return generateStoneGrainTile(tileSize, dpr, grainSize, contrast, stone, seed)
    }, [tileSize, dpr, grainSize, contrast, stone, seed])

    return (
        <div
            aria-hidden="true"
            inert={true}
            data-slot="grain-effect"
            className={cn(
                "pointer-events-none select-none absolute inset-0 -z-1 rounded-[inherit] overflow-hidden transform-gpu backface-hidden",
                className
            )}
            style={{
                backgroundImage: tileUrl ? `url("${tileUrl}")` : undefined,
                backgroundRepeat: "repeat",
                backgroundSize: `${tileSize}px ${tileSize}px`,
                mixBlendMode: blendMode,
                opacity,
                ...style,
            }}
            {...props}
        />
    )
}

