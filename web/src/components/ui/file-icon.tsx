import * as React from "react"
import { cn } from "@/lib/utils"

export type FileIconVariant =
    | "slate"
    | "destructive"
    | "accent"
    | "success"
    | "warning"
    | "info"

interface FileIconPalette {
    body: [string, string, string]
    flap: [string, string]
    border: [string, string, string, string]
    crease: string
    text: [string, string]
}

const FILE_ICON_PALETTES: Record<FileIconVariant, FileIconPalette> = {
    slate: {
        body: ["#242426", "#313134", "#3e3e42"],
        flap: ["#3c3c40", "#525256"],
        border: [
            "rgba(255, 255, 255, 0.28)",
            "rgba(255, 255, 255, 0.08)",
            "rgba(255, 255, 255, 0.10)",
            "rgba(255, 255, 255, 0.22)",
        ],
        crease: "rgba(255, 255, 255, 0.16)",
        text: ["#ffffff", "#cfcfd4"],
    },
    destructive: {
        body: ["#2a181b", "#3d1e23", "#52252b"],
        flap: ["#50252c", "#6c313a"],
        border: [
            "rgba(242, 138, 140, 0.42)",
            "rgba(242, 138, 140, 0.12)",
            "rgba(242, 138, 140, 0.14)",
            "rgba(242, 138, 140, 0.30)",
        ],
        crease: "rgba(242, 138, 140, 0.24)",
        text: ["#fff0f0", "#f4b4b6"],
    },
    accent: {
        body: ["#211b2e", "#2f2445", "#3f2f5e"],
        flap: ["#3d2e5c", "#54407d"],
        border: [
            "rgba(188, 177, 247, 0.42)",
            "rgba(138, 105, 230, 0.14)",
            "rgba(138, 105, 230, 0.16)",
            "rgba(188, 177, 247, 0.30)",
        ],
        crease: "rgba(188, 177, 247, 0.24)",
        text: ["#f5f3ff", "#cdc4f7"],
    },
    success: {
        body: ["#162620", "#1e372e", "#284a3d"],
        flap: ["#27483c", "#356252"],
        border: [
            "rgba(165, 230, 205, 0.38)",
            "rgba(165, 230, 205, 0.10)",
            "rgba(165, 230, 205, 0.12)",
            "rgba(165, 230, 205, 0.28)",
        ],
        crease: "rgba(165, 230, 205, 0.22)",
        text: ["#effcf6", "#b6e6d2"],
    },
    warning: {
        body: ["#292216", "#3b301d", "#4f4024"],
        flap: ["#4d3e23", "#69542e"],
        border: [
            "rgba(240, 215, 150, 0.40)",
            "rgba(240, 215, 150, 0.11)",
            "rgba(240, 215, 150, 0.13)",
            "rgba(240, 215, 150, 0.28)",
        ],
        crease: "rgba(240, 215, 150, 0.22)",
        text: ["#fdf9ed", "#ebd6a4"],
    },
    info: {
        body: ["#17212e", "#1f3045", "#29405c"],
        flap: ["#283e5a", "#37557a"],
        border: [
            "rgba(177, 219, 250, 0.40)",
            "rgba(113, 155, 209, 0.12)",
            "rgba(113, 155, 209, 0.14)",
            "rgba(177, 219, 250, 0.28)",
        ],
        crease: "rgba(177, 219, 250, 0.22)",
        text: ["#f0f7ff", "#bdd9f5"],
    },
}

const VARIANT_EXTENSIONS: Record<Exclude<FileIconVariant, "slate">, string[]> = {
    destructive: ["pdf", "ppt", "pptx", "sql", "avi", "aac"],
    accent: ["png", "gif", "webp", "avif", "tif", "tiff", "fig", "indd"],
    success: ["xls", "xlsx", "csv", "zip", "tar", "gz", "rar", "7z", "html", "bmp"],
    warning: ["js", "jsx", "mjs", "json", "svg", "mp4", "mpg", "flv", "ai", "eps"],
    info: ["ts", "tsx", "doc", "docx", "jpg", "jpeg", "mov", "mp3", "wav", "psd", "xml", "iso"],
}

const EXTENSION_VARIANT: Record<string, FileIconVariant> = Object.fromEntries(
    Object.entries(VARIANT_EXTENSIONS).flatMap(([variant, exts]) =>
        exts.map((ext) => [ext, variant as FileIconVariant])
    )
)

const BODY_PATH =
    "M9 2.5H23.5C28.5 2.5 34.5 8.5 34.5 13.5V34A3.5 3.5 0 0 1 31 37.5H9A3.5 3.5 0 0 1 5.5 34V6A3.5 3.5 0 0 1 9 2.5Z"

const FLAP_PATH =
    "M23.5 2.5C28.5 2.5 34.5 8.5 34.5 13.5H27A3.5 3.5 0 0 1 23.5 10V2.5Z"

export interface FileIconProps extends React.ComponentProps<"svg"> {
    extension?: string
    variant?: FileIconVariant
}

function FileIcon({
    extension = "FILE",
    variant,
    className,
    ...props
}: FileIconProps) {
    const id = React.useId()
    const bodyGradId = `${id}-body`
    const flapGradId = `${id}-flap`
    const borderGradId = `${id}-border`
    const textGradId = `${id}-text`
    const clipId = `${id}-clip`

    const label = (extension.trim() || "FILE").slice(0, 4).toUpperCase()
    const resolvedVariant = variant ?? EXTENSION_VARIANT[label.toLowerCase()] ?? "slate"
    const palette = FILE_ICON_PALETTES[resolvedVariant]
    const fontSize = label.length >= 4 ? "7.8" : label.length === 3 ? "9.8" : "10.5"

    return (
        <svg
            data-slot="file-icon"
            data-variant={resolvedVariant}
            width={30}
            height={36}
            viewBox="5 2 30 36"
            fill="none"
            aria-hidden="true"
            className={cn(className)}
            {...props}
        >
            <defs>
                <linearGradient id={bodyGradId} x1="0" y1="2.5" x2="0" y2="37.5" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor={palette.body[0]} />
                    <stop offset="55%" stopColor={palette.body[1]} />
                    <stop offset="100%" stopColor={palette.body[2]} />
                </linearGradient>

                <linearGradient id={flapGradId} x1="23.5" y1="2.5" x2="34.5" y2="13.5" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor={palette.flap[0]} />
                    <stop offset="100%" stopColor={palette.flap[1]} />
                </linearGradient>

                <linearGradient id={borderGradId} x1="5.5" y1="2.5" x2="34.5" y2="37.5" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor={palette.border[0]} />
                    <stop offset="35%" stopColor={palette.border[1]} />
                    <stop offset="70%" stopColor={palette.border[2]} />
                    <stop offset="100%" stopColor={palette.border[3]} />
                </linearGradient>

                <linearGradient id={textGradId} x1="0" y1="22" x2="0" y2="33" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor={palette.text[0]} />
                    <stop offset="100%" stopColor={palette.text[1]} />
                </linearGradient>

                <clipPath id={clipId}>
                    <path d={BODY_PATH} />
                </clipPath>
            </defs>

            <path d={BODY_PATH} fill={`url(#${bodyGradId})`} />

            <g clipPath={`url(#${clipId})`}>
                <path
                    d="M23.5 2.5V10.5A4 4 0 0 0 27.5 14.5H34.5"
                    stroke="rgba(0, 0, 0, 0.42)"
                    strokeWidth="2"
                />
                <path d={FLAP_PATH} fill={`url(#${flapGradId})`} />
                <path
                    d="M23.5 2.5V10A3.5 3.5 0 0 0 27 13.5H34.5"
                    stroke={palette.crease}
                    strokeWidth="0.75"
                />
            </g>

            <path
                d={BODY_PATH}
                stroke={`url(#${borderGradId})`}
                strokeWidth="1"
            />

            <text
                x="20"
                y="27.5"
                textAnchor="middle"
                dominantBaseline="central"
                fill={`url(#${textGradId})`}
                fontSize={fontSize}
                fontWeight="600"
                letterSpacing="0.03em"
                style={{
                    fontFamily: "var(--font-sans), sans-serif",
                    filter: "drop-shadow(0 1px 1px rgba(0, 0, 0, 0.45))",
                }}
            >
                {label}
            </text>
        </svg>
    )
}

export { FileIcon }
