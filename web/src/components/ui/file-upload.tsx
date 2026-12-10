"use client"

import * as React from "react"
import { UploadIcon } from "lucide-react"
import { cn, formatFileSize } from "@/lib/utils"
import { ShineEffect } from "./effects/shine-effect"
import { ErrorDialog } from "@/components/ui/error-dialog"

export enum FileRejectionCode {
    FILE_INVALID_TYPE = "file-invalid-type",
    FILE_TOO_LARGE = "file-too-large",
    TOO_MANY_FILES = "too-many-files",
}

export interface FileRejection {
    file: File
    code: FileRejectionCode
    message: string
}

function matchesAccept(file: File, accept?: string): boolean {
    if (!accept) return true
    const patterns = accept.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean)
    if (patterns.length === 0) return true

    const name = file.name.toLowerCase()
    const mime = file.type.toLowerCase()

    return patterns.some((pattern) => {
        if (pattern === "*" || pattern === "*/*") return true
        if (pattern.startsWith(".")) return name.endsWith(pattern)
        if (pattern.endsWith("/*")) return mime.startsWith(pattern.slice(0, -1))
        return mime === pattern
    })
}

function formatAccept(accept?: string): string | undefined {
    if (!accept) return undefined
    const labels = accept
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .map((p) => (p.startsWith(".") ? p.slice(1).toUpperCase() : p))
    return labels.length > 0 ? [...new Set(labels)].join(", ") : undefined
}

function formatMeta(maxFiles?: number, maxSize?: number): string | undefined {
    const parts = [
        maxFiles !== undefined ? `Up to ${maxFiles} ${maxFiles === 1 ? "file" : "files"}` : null,
        maxSize !== undefined ? `Max ${formatFileSize(maxSize)} each` : null,
    ].filter(Boolean)
    return parts.length > 0 ? parts.join(" · ") : undefined
}

function getProvidedFileType(file: File): string {
    const name = file.name.trim()
    const ext = name.includes(".") ? name.split(".").pop()?.trim() : ""
    if (ext) return ext.toUpperCase()
    return file.type || "Unknown"
}

function isSameFile(a: File, b: File): boolean {
    return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified
}

function TooManyFilesErrorBody({
    uploaded,
    maxAllowed,
}: {
    uploaded: number
    maxAllowed: number
}) {
    return (
        <div className="overflow-hidden rounded-xl bg-white/4 divide-y divide-white/6 px-3.5">
            <div className="flex justify-between py-2.5">
                <span className="text-foreground font-medium">Uploaded</span>
                <span className="tabular-nums text-destructive">
                    {uploaded} {uploaded === 1 ? "file" : "files"}
                </span>
            </div>
            <div className="flex justify-between py-2.5">
                <span className="text-foreground font-medium">Max allowed</span>
                <span className="tabular-nums text-secondary">
                    {maxAllowed} {maxAllowed === 1 ? "file" : "files"}
                </span>
            </div>
        </div>
    )
}

function InvalidFileTypeErrorBody({
    providedType,
    acceptedTypes,
}: {
    providedType: string
    acceptedTypes: string
}) {
    return (
        <div className="overflow-hidden rounded-xl bg-white/4 divide-y divide-white/6 px-3.5">
            <div className="flex flex-col py-2.5">
                <span className="text-foreground font-medium">Provided</span>
                <span className="text-destructive">{providedType}</span>
            </div>
            <div className="flex flex-col py-2.5">
                <span className="text-foreground font-medium">Accepted</span>
                <span className="text-secondary">{acceptedTypes}</span>
            </div>
        </div>
    )
}

function FileTooLargeErrorBody({
    fileSize,
    maxAllowed,
}: {
    fileSize: number
    maxAllowed: number
}) {
    return (
        <div className="overflow-hidden rounded-xl bg-white/4 divide-y divide-white/6 px-3.5">
            <div className="flex flex-col py-2.5">
                <span className="text-foreground font-medium">File size</span>
                <span className="tabular-nums text-secondary">
                    {formatFileSize(fileSize)}
                </span>
            </div>
            <div className="flex flex-col py-2.5 font-medium">
                <span className="text-foreground">Max allowed</span>
                <span className="tabular-nums text-secondary">
                    {formatFileSize(maxAllowed)}
                </span>
            </div>
        </div>
    )
}

interface FileUploadContextValue {
    files: File[]
    isDragging: boolean
    setIsDragging: React.Dispatch<React.SetStateAction<boolean>>
    disabled: boolean
    invalid: boolean
    accept?: string
    maxFiles?: number
    maxSize?: number
    openFileDialog: () => void
    addFiles: (incoming: FileList | File[]) => void
    removeFile: (fileOrIndex: File | number) => void
    clearFiles: () => void
}

const FileUploadContext = React.createContext<FileUploadContextValue | null>(null)

function useFileUpload() {
    const context = React.useContext(FileUploadContext)
    if (!context) {
        throw new Error("FileUpload components must be used within <FileUpload>")
    }
    return context
}

export interface FileUploadProps extends React.ComponentProps<"div"> {
    files?: File[]
    defaultFiles?: File[]
    onFilesChange?: (files: File[]) => void
    onFilesAccepted?: (files: File[]) => void
    onFilesRejected?: (rejections: FileRejection[]) => void
    accept?: string
    multiple?: boolean
    maxFiles?: number
    maxSize?: number
    disabled?: boolean
    invalid?: boolean
    name?: string
}

function FileUpload({
    files: controlledFiles,
    defaultFiles = [],
    onFilesChange,
    onFilesAccepted,
    onFilesRejected,
    accept,
    multiple = true,
    maxFiles,
    maxSize,
    disabled = false,
    invalid = false,
    name,
    className,
    children,
    ...props
}: FileUploadProps) {
    const inputRef = React.useRef<HTMLInputElement>(null)
    const [uncontrolledFiles, setUncontrolledFiles] = React.useState<File[]>(defaultFiles)
    const [errorOpen, setErrorOpen] = React.useState(false)
    const [errorDialog, setErrorDialog] = React.useState<{
        title: string
        description: string
        body?: React.ReactNode
    }>({ title: "", description: "" })
    const [isDragging, setIsDragging] = React.useState(false)

    const isControlled = controlledFiles !== undefined
    const files = isControlled ? controlledFiles : uncontrolledFiles
    const effectiveLimit = multiple ? maxFiles : 1

    const updateFiles = (nextFiles: File[]) => {
        if (!isControlled) setUncontrolledFiles(nextFiles)
        onFilesChange?.(nextFiles)
    }

    const openFileDialog = () => {
        if (!disabled) inputRef.current?.click()
    }

    const showError = (title: string, description: string, body?: React.ReactNode) => {
        setErrorDialog({ title, description, body })
        setErrorOpen(true)
    }

    const addFiles = (incoming: FileList | File[]) => {
        if (disabled) return
        const candidates = Array.from(incoming)
        if (candidates.length === 0) return

        const baseFiles = multiple ? files : []
        if (effectiveLimit !== undefined && baseFiles.length + candidates.length > effectiveLimit) {
            const description = "Select fewer files and try again."
            const totalSelected = baseFiles.length + candidates.length
            showError(
                "Too many uploads",
                description,
                <TooManyFilesErrorBody
                    uploaded={totalSelected}
                    maxAllowed={effectiveLimit}
                />
            )
            onFilesRejected?.(
                candidates.map((file) => ({
                    file,
                    code: FileRejectionCode.TOO_MANY_FILES,
                    message: description,
                }))
            )
            return
        }

        const accepted: File[] = []
        const rejections: FileRejection[] = []

        for (const file of candidates) {
            if (!matchesAccept(file, accept)) {
                rejections.push({
                    file,
                    code: FileRejectionCode.FILE_INVALID_TYPE,
                    message: `${file.name} isn't supported.`,
                })
            } else if (maxSize !== undefined && file.size > maxSize) {
                rejections.push({
                    file,
                    code: FileRejectionCode.FILE_TOO_LARGE,
                    message: `${file.name} is too large to upload.`,
                })
            } else {
                accepted.push(file)
            }
        }

        if (rejections.length > 0) {
            const firstError = rejections[0]
            const acceptedTypes = formatAccept(accept)
            let body: React.ReactNode

            if (firstError.code === FileRejectionCode.FILE_INVALID_TYPE && acceptedTypes) {
                body = (<InvalidFileTypeErrorBody providedType={getProvidedFileType(firstError.file)} acceptedTypes={acceptedTypes} />)
            } else if (firstError.code === FileRejectionCode.FILE_TOO_LARGE && maxSize !== undefined) {
                body = (<FileTooLargeErrorBody fileSize={firstError.file.size} maxAllowed={maxSize} />)
            }

            showError(
                firstError.code === FileRejectionCode.FILE_TOO_LARGE ? "File too large" : "Incorrect file type",
                firstError.message,
                body
            )
            onFilesRejected?.(rejections)
        }
        if (accepted.length > 0) {
            updateFiles(multiple ? [...files, ...accepted] : accepted.slice(0, 1))
            onFilesAccepted?.(accepted)
        }
    }

    const removeFile = (fileOrIndex: File | number) => {
        updateFiles(
            typeof fileOrIndex === "number"
                ? files.filter((_, i) => i !== fileOrIndex)
                : files.filter((item) => !isSameFile(item, fileOrIndex))
        )
    }

    const clearFiles = () => updateFiles([])

    return (
        <FileUploadContext.Provider
            value={{
                files,
                isDragging,
                setIsDragging,
                disabled,
                invalid,
                accept,
                maxFiles: effectiveLimit,
                maxSize,
                openFileDialog,
                addFiles,
                removeFile,
                clearFiles,
            }}
        >
            <div
                data-slot="file-upload"
                data-dragging={isDragging ? "" : undefined}
                data-disabled={disabled ? "" : undefined}
                data-invalid={invalid ? "" : undefined}
                className={cn("flex w-full flex-col gap-3", className)}
                {...props}
            >
                <input
                    ref={inputRef}
                    type="file"
                    name={name}
                    accept={accept}
                    multiple={multiple}
                    disabled={disabled}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="sr-only"
                    onChange={(e) => {
                        if (e.target.files) addFiles(e.target.files)
                        e.target.value = ""
                    }}
                />
                {children}
            </div>

            <ErrorDialog
                open={errorOpen}
                onOpenChange={setErrorOpen}
                title={errorDialog.title}
                description={errorDialog.description}
            >
                {errorDialog.body}
            </ErrorDialog>
        </FileUploadContext.Provider>
    )
}

export interface FileUploadDropzoneProps extends Omit<React.ComponentProps<"div">, "title"> {
    title?: React.ReactNode
    description?: React.ReactNode
    meta?: React.ReactNode
    icon?: React.ReactNode
}

function FileUploadDropzone({
    className,
    children,
    title,
    description,
    meta,
    icon,
    onClick,
    onKeyDown,
    onDragEnter,
    onDragOver,
    onDragLeave,
    onDrop,
    ...props
}: FileUploadDropzoneProps) {
    const { isDragging, setIsDragging, disabled, invalid, accept, maxFiles, maxSize, openFileDialog, addFiles } =
        useFileUpload()

    const resolvedTitle = title ?? (disabled ? "Uploads disabled" : "Drop files here or click to browse")
    const resolvedDescription = description ?? formatAccept(accept)
    const resolvedMeta = meta ?? formatMeta(maxFiles, maxSize)

    return (
        <div
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled || undefined}
            data-slot="file-upload-dropzone"
            data-dragging={isDragging ? "" : undefined}
            data-disabled={disabled ? "" : undefined}
            data-invalid={invalid ? "" : undefined}
            onClick={(e) => {
                onClick?.(e)
                if (!e.defaultPrevented) openFileDialog()
            }}
            onKeyDown={(e) => {
                onKeyDown?.(e)
                if (!e.defaultPrevented && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault()
                    openFileDialog()
                }
            }}
            onDragEnter={(e) => {
                onDragEnter?.(e)
                if (disabled) return
                e.preventDefault()
                if (e.dataTransfer.items.length > 0) setIsDragging(true)
            }}
            onDragOver={(e) => {
                onDragOver?.(e)
                if (disabled) return
                e.preventDefault()
                e.dataTransfer.dropEffect = "copy"
                if (!isDragging) setIsDragging(true)
            }}
            onDragLeave={(e) => {
                onDragLeave?.(e)
                if (!disabled && !e.currentTarget.contains(e.relatedTarget as Node)) {
                    setIsDragging(false)
                }
            }}
            onDrop={(e) => {
                onDrop?.(e)
                if (disabled) return
                e.preventDefault()
                setIsDragging(false)
                if (e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files)
            }}
            className={cn(
                "group/dropzone relative flex w-full cursor-pointer select-none flex-col items-center justify-center text-center outline-none",
                "rounded-xl border-2 border-dashed border-white/15 bg-white/[0.02] px-6 py-8 transition-colors duration-150",
                "data-dragging:border-accent-border data-dragging:border-solid data-dragging:bg-card-active",
                "focus-visible:focus-ring",
                "data-disabled:pointer-events-none data-disabled:opacity-50",
                className
            )}
            {...props}
        >
            {children ?? (
                <div className="flex flex-col gap-4">
                    <div
                        data-slot="file-upload-icon"
                        aria-hidden="true"
                        className="relative mx-auto size-10 rounded-lg bg-white/10 p-1.75 text-foreground transition-colors [&_svg]:pointer-events-none [&_svg]:size-full"
                    >
                        <ShineEffect opacity={0.2} end={100} />
                        {icon ?? <UploadIcon />}
                    </div>
                    <p data-slot="file-upload-title" className="text-base font-medium leading-snug text-foreground">
                        {resolvedTitle}
                    </p>
                    <div className="flex flex-col gap-1">
                        {resolvedDescription && (
                            <p data-slot="file-upload-description" className="text-sm leading-snug text-secondary">
                                {resolvedDescription}
                            </p>
                        )}
                        {resolvedMeta && (
                            <p data-slot="file-upload-meta" className="text-sm leading-snug text-muted">
                                {resolvedMeta}
                            </p>
                        )}
                    </div>

                </div>
            )}
        </div>
    )
}

export interface FileUploadListProps extends React.ComponentProps<"div"> {
    showHeader?: boolean
    orientation?: "horizontal" | "vertical"
}

function FileUploadList({
    className,
    showHeader = true,
    orientation = "horizontal",
    children,
    ...props
}: FileUploadListProps) {
    const { files } = useFileUpload()
    if (files.length === 0) return null

    return (
        <div
            data-slot="file-upload-list"
            data-orientation={orientation}
            className={cn("flex min-w-0 flex-col gap-2", className)}
            {...props}
        >
            <div
                data-slot="file-upload-items"
                className={
                    orientation === "horizontal"
                        ? "flex min-w-0 gap-2.5 overflow-x-auto pb-1.5 snap-x snap-mandatory overscroll-x-contain"
                        : "flex flex-col gap-2"
                }
            >
                {children}
            </div>
            {showHeader && (
                <div data-slot="file-upload-list-footer" className="flex items-center justify-between px-0.5 text-sm text-secondary">
                    <FileUploadCount />
                    <FileUploadClear />
                </div>
            )}
        </div>
    )
}

function FileUploadCount({ className, children, ...props }: React.ComponentProps<"span">) {
    const { files, maxFiles } = useFileUpload()
    const unit = maxFiles !== undefined ? (maxFiles === 1 ? "file" : "files") : files.length === 1 ? "file" : "files"
    const defaultLabel = maxFiles !== undefined ? `${files.length} / ${maxFiles} ${unit}` : `${files.length} ${unit}`

    return (
        <span data-slot="file-upload-count" className={cn("tabular-nums", className)} {...props}>
            {children ?? defaultLabel}
        </span>
    )
}

function FileUploadClear({ className, children, onClick, type = "button", ...props }: React.ComponentProps<"button">) {
    const { files, disabled, clearFiles } = useFileUpload()
    if (files.length === 0) return null

    return (
        <button
            type={type}
            disabled={disabled}
            data-slot="file-upload-clear"
            onClick={(e) => {
                onClick?.(e)
                if (!e.defaultPrevented && !disabled) clearFiles()
            }}
            className={cn(
                "cursor-pointer text-muted transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
                className
            )}
            {...props}
        >
            {children ?? "Clear all"}
        </button>
    )
}

export {
    FileUpload,
    FileUploadDropzone,
    FileUploadList,
    FileUploadCount,
    FileUploadClear,
    useFileUpload,
}
