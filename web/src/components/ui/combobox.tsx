"use client"

import * as React from "react"
import { Combobox as ComboboxPrimitive } from "@base-ui/react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"
import { TriggerChevron } from "@/components/ui/trigger-chevron"
import {
    PopupShell,
    PopupItem,
    PopupItemText,
    PopupCheckIcon,
    PopupSeparator,
    PopupLabel,
} from "@/components/ui/popup-shell"
import {
    InputGroup,
    InputGroupInput,
    InputGroupAddon,
} from "@/components/ui/input-group"
import { Indicator, IndicatorActive } from "@/components/ui/indicator"

const ComboboxMultipleContext = React.createContext(false)

function Combobox<Value, Multiple extends boolean | undefined = false>(
    props: ComboboxPrimitive.Root.Props<Value, Multiple>
) {
    return (
        <ComboboxMultipleContext.Provider value={Boolean(props.multiple)}>
            <ComboboxPrimitive.Root {...props} />
        </ComboboxMultipleContext.Provider>
    )
}

const ComboboxCollection = ComboboxPrimitive.Collection
const ComboboxValue = ComboboxPrimitive.Value

function useComboboxAnchor() {
    return React.useRef<HTMLDivElement | null>(null)
}

function ComboboxTrigger({
    className,
    children,
    ...props
}: ComboboxPrimitive.Trigger.Props) {
    return (
        <ComboboxPrimitive.Trigger
            data-slot="combobox-trigger"
            className={cn("group/trigger", className)}
            {...props}
        >
            {children ?? <TriggerChevron />}
        </ComboboxPrimitive.Trigger>
    )
}

function ComboboxInput({
    className,
    children,
    disabled,
    showTrigger = true,
    ...props
}: ComboboxPrimitive.Input.Props & {
    showTrigger?: boolean
}) {
    return (
        <ComboboxPrimitive.InputGroup render={<InputGroup className={cn(className)} />}>
            <ComboboxPrimitive.Input
                render={<InputGroupInput disabled={disabled} />}
                {...props}
            />
            {showTrigger && (
                <InputGroupAddon align="inline-end">
                    <ComboboxTrigger />
                </InputGroupAddon>
            )}
            {children}
        </ComboboxPrimitive.InputGroup>
    )
}

function ComboboxContent({
    className,
    children,
    side = "bottom",
    sideOffset = 6,
    align = "start",
    alignOffset = 0,
    anchor,
    finalFocus = false,
    ...props
}: ComboboxPrimitive.Popup.Props &
    Pick<
        ComboboxPrimitive.Positioner.Props,
        "side" | "align" | "sideOffset" | "alignOffset" | "anchor"
    >) {
    return (
        <ComboboxPrimitive.Portal>
            <ComboboxPrimitive.Positioner
                side={side}
                sideOffset={sideOffset}
                align={align}
                alignOffset={alignOffset}
                anchor={anchor}
                className="isolate z-50"
            >
                <ComboboxPrimitive.Popup
                    data-slot="combobox-content"
                    finalFocus={finalFocus}
                    className={cn("w-(--anchor-width)", className)}
                    render={<PopupShell />}
                    {...props}
                >
                    {children}
                </ComboboxPrimitive.Popup>
            </ComboboxPrimitive.Positioner>
        </ComboboxPrimitive.Portal>
    )
}

function ComboboxList({
    className,
    ...props
}: ComboboxPrimitive.List.Props) {
    return (
        <ComboboxPrimitive.List
            data-slot="combobox-list"
            className={cn("flex flex-col has-[>[data-slot=combobox-group]]:gap-2", className)}
            {...props}
        />
    )
}

function ComboboxItemIndicator({
    className,
    children,
    ...props
}: ComboboxPrimitive.ItemIndicator.Props) {
    const isMultiple = React.useContext(ComboboxMultipleContext)

    if (isMultiple && !children) {
        return (
            <Indicator shape="square" className={cn("ml-auto size-4.25", className)}>
                <ComboboxPrimitive.ItemIndicator
                    data-slot="combobox-item-indicator"
                    render={<IndicatorActive iconClassName="text-white!" />}
                    {...props}
                />
            </Indicator>
        )
    }

    return (
        <ComboboxPrimitive.ItemIndicator
            data-slot="combobox-item-indicator"
            className={cn("ml-auto flex items-center justify-center shrink-0 text-current", className)}
            {...props}
        >
            {children ?? <PopupCheckIcon />}
        </ComboboxPrimitive.ItemIndicator>
    )
}

function ComboboxItem({
    className,
    children,
    inset,
    variant = "default",
    ...props
}: ComboboxPrimitive.Item.Props & {
    inset?: boolean
    variant?: "default" | "destructive"
}) {
    return (
        <ComboboxPrimitive.Item
            data-slot="combobox-item"
            data-inset={inset}
            data-variant={variant}
            className={className}
            render={<PopupItem variant={variant} className={cn(inset && "pl-7")} />}
            {...props}
        >
            <PopupItemText>{children}</PopupItemText>
            <ComboboxItemIndicator />
        </ComboboxPrimitive.Item>
    )
}

function ComboboxGroup({ className, ...props }: ComboboxPrimitive.Group.Props) {
    return (
        <ComboboxPrimitive.Group
            data-slot="combobox-group"
            className={cn("scroll-my-1", className)}
            {...props}
        />
    )
}

function ComboboxLabel({
    inset,
    ...props
}: ComboboxPrimitive.GroupLabel.Props & {
    inset?: boolean
}) {
    return (
        <ComboboxPrimitive.GroupLabel
            data-slot="combobox-label"
            data-inset={inset}
            render={<PopupLabel inset={inset} />}
            {...props}
        />
    )
}

function ComboboxEmpty({
    className,
    children,
    ...props
}: ComboboxPrimitive.Empty.Props) {
    return (
        <ComboboxPrimitive.Empty
            data-slot="combobox-empty"
            {...props}
        >
            <div
                className={cn(
                    "flex items-center justify-center py-4 text-center text-base text-secondary select-none",
                    className
                )}
            >
                {children ?? "No results found."}
            </div>
        </ComboboxPrimitive.Empty>
    )
}

function ComboboxSeparator(props: ComboboxPrimitive.Separator.Props) {
    return (
        <ComboboxPrimitive.Separator
            data-slot="combobox-separator"
            render={<PopupSeparator />}
            {...props}
        />
    )
}

function ComboboxChips({
    className,
    ...props
}: ComboboxPrimitive.Chips.Props & React.ComponentPropsWithRef<typeof ComboboxPrimitive.Chips>) {
    return (
        <ComboboxPrimitive.Chips
            data-slot="combobox-chips"
            className={cn(
                "input-shell min-h-9 h-auto flex-wrap py-1.25 px-1.5 gap-1.25",
                className
            )}
            {...props}
        />
    )
}

function ComboboxChip({
    className,
    children,
    showRemove = true,
    ...props
}: ComboboxPrimitive.Chip.Props & {
    showRemove?: boolean
}) {
    return (
        <ComboboxPrimitive.Chip
            data-slot="combobox-chip"
            className={cn(
                "flex h-6 w-fit items-center justify-center gap-1 rounded-sm bg-white/8 inset-ring inset-ring-white/8 px-2 text-sm font-medium whitespace-nowrap text-foreground outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-accent-border has-disabled:pointer-events-none has-disabled:opacity-50 has-data-[slot=combobox-chip-remove]:pr-1",
                className
            )}
            {...props}
        >
            {children}
            {showRemove && (
                <ComboboxPrimitive.ChipRemove
                    data-slot="combobox-chip-remove"
                    aria-label="Remove"
                    className="inline-flex size-4 items-center justify-center text-muted hover:text-foreground cursor-pointer outline-none focus-visible:focus-ring"
                >
                    <X className="size-3 pointer-events-none" />
                </ComboboxPrimitive.ChipRemove>
            )}
        </ComboboxPrimitive.Chip>
    )
}

function ComboboxChipsInput({
    className,
    ...props
}: ComboboxPrimitive.Input.Props) {
    return (
        <ComboboxPrimitive.Input
            data-slot="combobox-chips-input"
            className={cn("min-w-10 flex-1 bg-transparent outline-none px-1 text-base text-foreground placeholder:text-muted", className)}
            {...props}
        />
    )
}

export {
    Combobox,
    ComboboxCollection,
    ComboboxValue,
    ComboboxInput,
    ComboboxChips,
    ComboboxChip,
    ComboboxChipsInput,
    ComboboxContent,
    ComboboxList,
    ComboboxItem,
    ComboboxGroup,
    ComboboxLabel,
    ComboboxEmpty,
    ComboboxSeparator,
    ComboboxTrigger,
    ComboboxItemIndicator,
    useComboboxAnchor,
}
