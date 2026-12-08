"use client"

import * as React from "react"
import { cn, formatFileSize, getFileExtensionFromName } from "@/lib/utils"
import { FileIcon } from "@/components/ui/file-icon"
import { BlurMirrorEffect } from "@/components/ui/effects/blur-mirror-effect"
import { GrainEffect } from "@/components/ui/effects/grain-effect"

function useFilePreviewUrl(file?: File) {
    const [src, setSrc] = React.useState<string>()
    const isImage = Boolean(file?.type.startsWith("image/"))

    React.useEffect(() => {
        if (!file || !isImage) return
        const reader = new FileReader()
        reader.onload = () => setSrc(reader.result as string)
        reader.readAsDataURL(file)
        return () => reader.abort()
    }, [file, isImage])

    return isImage ? src : undefined
}

function Attachment({
    className,
    state = "done",
    size = "default",
    orientation = "horizontal",
    children,
    ...props
}: React.ComponentProps<"div"> & {
    state?: "idle" | "uploading" | "processing" | "error" | "done"
    size?: "default" | "sm" | "xs"
    orientation?: "horizontal" | "vertical"
}) {
    return (
        <div
            data-slot="attachment"
            data-state={state}
            data-size={size}
            data-orientation={orientation}
            className={cn(
                "group/attachment relative isolate overflow-hidden min-w-0 max-w-full p-2.5 flex items-center gap-3 bg-[rgb(22,22,22)] inset-ring-2 inset-ring-border/75 rounded-lg",
                "data-[orientation=horizontal]:w-full",
                "data-[orientation=vertical]:h-32 data-[orientation=vertical]:aspect-4/3 data-[orientation=vertical]:shrink-0 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-start data-[orientation=vertical]:justify-center data-[orientation=vertical]:gap-3 data-[orientation=vertical]:p-4 data-[orientation=vertical]:snap-start",
                className
            )}
            {...props}
        >
            <GrainEffect
                opacity={0.25}
                grainSize={0.8}
                blendMode="soft-light"
                className="-z-1"
            />
            {children}
        </div>
    )
}

function AttachmentMedia({
    className,
    file,
    extension,
    ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
    file?: File
    extension?: string
}) {
    const previewUrl = useFilePreviewUrl(file)
    const content = previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previewUrl} alt={file?.name ?? ""} />
    ) : (
        <FileIcon extension={extension ?? getFileExtensionFromName(file?.name)} className="h-full w-auto" />
    )

    const mediaClassName = cn(
        "flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md [&>img]:size-full [&>img]:object-cover",
        "group-data-[orientation=vertical]/attachment:size-11 group-data-[orientation=vertical]/attachment:justify-start",
        className
    )

    return (
        <>
            <BlurMirrorEffect
                className="-z-2 rounded-[inherit]"
                scale={2.2}
                blurAmount={20}
                brightness={2.2}
                saturate={2.2}
                contentClassName={cn(
                    "flex overflow-visible opacity-15",
                    "items-center justify-start p-2.5 origin-[28px_50%]",
                    "group-data-[orientation=vertical]/attachment:flex-col group-data-[orientation=vertical]/attachment:items-start group-data-[orientation=vertical]/attachment:justify-start group-data-[orientation=vertical]/attachment:p-4 group-data-[orientation=vertical]/attachment:origin-[34px_38px]"
                )}
            >
                <div className={mediaClassName}>{content}</div>
            </BlurMirrorEffect>
            <div data-slot="attachment-media" className={mediaClassName} {...props}>
                {content}
            </div>
        </>
    )
}

function AttachmentContent({
    className,
    ...props
}: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="attachment-content"
            className={cn(
                "min-w-0 flex-1 flex flex-col gap-1.25",
                "group-data-[orientation=vertical]/attachment:flex-none group-data-[orientation=vertical]/attachment:w-full",
                className
            )}
            {...props}
        />
    )
}

function AttachmentTitle({
    className,
    file,
    children,
    ...props
}: React.ComponentProps<"span"> & {
    file?: File
}) {
    return (
        <span
            data-slot="attachment-title"
            className={cn(
                "truncate text-base font-medium",
                "group-data-[orientation=vertical]/attachment:text-base group-data-[orientation=vertical]/attachment:leading-tight",
                className
            )}
            {...props}
        >
            {children ?? file?.name}
        </span>
    )
}

function AttachmentDescription({
    className,
    file,
    children,
    ...props
}: React.ComponentProps<"span"> & {
    file?: File
}) {
    return (
        <span
            data-slot="attachment-description"
            className={cn(
                "truncate text-sm text-muted",
                "group-data-[orientation=vertical]/attachment:text-sm group-data-[orientation=vertical]/attachment:leading-tight",
                className
            )}
            {...props}
        >
            {children ?? (file ? `${getFileExtensionFromName(file.name)} · ${formatFileSize(file.size)}` : null)}
        </span>
    )
}

function AttachmentActions({
    className,
    ...props
}: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="attachment-actions"
            className={cn(
                "flex shrink-0 items-center justify-center w-6 h-6",
                "group-data-[orientation=vertical]/attachment:absolute group-data-[orientation=vertical]/attachment:top-1.5 group-data-[orientation=vertical]/attachment:right-1.5",
                className
            )}
            {...props}
        />
    )
}

function AttachmentAction({
    className,
    type = "button",
    ...props
}: React.ComponentProps<"button">) {
    return (
        <button
            data-slot="attachment-action"
            type={type}
            className={cn(
                "inline-flex items-center justify-center cursor-pointer text-muted hover:text-foreground [&_svg]:size-4",
                "group-data-[orientation=vertical]/attachment:[&_svg]:size-3.5",
                className
            )}
            {...props}
        />
    )
}

export {
    Attachment,
    AttachmentMedia,
    AttachmentContent,
    AttachmentTitle,
    AttachmentDescription,
    AttachmentActions,
    AttachmentAction,
}
