"use client"

import { Menu as MenuPrimitive } from "@base-ui/react/menu"
import { ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import {
    PopupShell,
    PopupItem,
    PopupItemText,
    PopupCheckIcon,
    PopupSeparator,
    PopupLabel,
} from "@/components/ui/popup-shell"
import { Indicator, IndicatorActive } from "@/components/ui/indicator"

function DropdownMenu({ ...props }: MenuPrimitive.Root.Props) {
    return <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />
}

function DropdownMenuTrigger({ ...props }: MenuPrimitive.Trigger.Props) {
    return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />
}

function DropdownMenuContent({
    className,
    children,
    side = "bottom",
    sideOffset = 6,
    align = "start",
    alignOffset = 0,
    anchor,
    finalFocus = false,
    ...props
}: MenuPrimitive.Popup.Props &
    Pick<
        MenuPrimitive.Positioner.Props,
        "align" | "alignOffset" | "side" | "sideOffset" | "anchor"
    >) {
    return (
        <MenuPrimitive.Portal>
            <MenuPrimitive.Positioner
                side={side}
                sideOffset={sideOffset}
                align={align}
                alignOffset={alignOffset}
                anchor={anchor}
                className="isolate z-50"
            >
                <MenuPrimitive.Popup
                    data-slot="dropdown-menu-content"
                    finalFocus={finalFocus}
                    className={cn("flex flex-col has-[>[data-slot=dropdown-menu-group]]:gap-2", className)}
                    render={<PopupShell />}
                    {...props}
                >
                    {children}
                </MenuPrimitive.Popup>
            </MenuPrimitive.Positioner>
        </MenuPrimitive.Portal>
    )
}

function DropdownMenuGroup({ className, ...props }: MenuPrimitive.Group.Props) {
    return (
        <MenuPrimitive.Group
            data-slot="dropdown-menu-group"
            className={cn("scroll-my-1", className)}
            {...props}
        />
    )
}

function DropdownMenuLabel({
    inset,
    ...props
}: MenuPrimitive.GroupLabel.Props & {
    inset?: boolean
}) {
    return (
        <MenuPrimitive.GroupLabel
            data-slot="dropdown-menu-label"
            data-inset={inset}
            render={<PopupLabel inset={inset} />}
            {...props}
        />
    )
}

function DropdownMenuItem({
    className,
    children,
    inset,
    variant = "default",
    ...props
}: MenuPrimitive.Item.Props & {
    inset?: boolean
    variant?: "default" | "destructive"
}) {
    return (
        <MenuPrimitive.Item
            data-slot="dropdown-menu-item"
            data-inset={inset}
            data-variant={variant}
            className={className}
            render={<PopupItem variant={variant} className={cn(inset && "pl-7")} />}
            {...props}
        >
            <PopupItemText>{children}</PopupItemText>
        </MenuPrimitive.Item>
    )
}

function DropdownMenuSub({ ...props }: MenuPrimitive.SubmenuRoot.Props) {
    return <MenuPrimitive.SubmenuRoot data-slot="dropdown-menu-sub" {...props} />
}

function DropdownMenuSubTrigger({
    className,
    inset,
    children,
    ...props
}: MenuPrimitive.SubmenuTrigger.Props & {
    inset?: boolean
}) {
    return (
        <MenuPrimitive.SubmenuTrigger
            data-slot="dropdown-menu-sub-trigger"
            data-inset={inset}
            className={className}
            render={<PopupItem className={cn(inset && "pl-7")} />}
            {...props}
        >
            <PopupItemText>{children}</PopupItemText>
            <ChevronRightIcon aria-hidden="true" className="ml-auto" />
        </MenuPrimitive.SubmenuTrigger>
    )
}

function DropdownMenuSubContent({
    align = "start",
    alignOffset = -3,
    side = "right",
    sideOffset = 5,
    className,
    ...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
    return (
        <DropdownMenuContent
            data-slot="dropdown-menu-sub-content"
            className={cn("w-auto min-w-44", className)}
            align={align}
            alignOffset={alignOffset}
            side={side}
            sideOffset={sideOffset}
            {...props}
        />
    )
}

function DropdownMenuCheckboxItem({
    className,
    children,
    checked,
    inset,
    ...props
}: MenuPrimitive.CheckboxItem.Props & {
    inset?: boolean
}) {
    return (
        <MenuPrimitive.CheckboxItem
            data-slot="dropdown-menu-checkbox-item"
            data-inset={inset}
            className={className}
            render={<PopupItem className={cn(inset && "pl-7")} />}
            checked={checked}
            {...props}
        >
            <PopupItemText>{children}</PopupItemText>
            <Indicator shape="square" className="ml-auto size-4.25">
                <MenuPrimitive.CheckboxItemIndicator render={<IndicatorActive iconClassName="text-white!" />} />
            </Indicator>
        </MenuPrimitive.CheckboxItem>
    )
}

function DropdownMenuRadioGroup({ ...props }: MenuPrimitive.RadioGroup.Props) {
    return (
        <MenuPrimitive.RadioGroup
            data-slot="dropdown-menu-radio-group"
            {...props}
        />
    )
}

function DropdownMenuRadioItem({
    className,
    children,
    inset,
    closeOnClick = true,
    ...props
}: MenuPrimitive.RadioItem.Props & {
    inset?: boolean
}) {
    return (
        <MenuPrimitive.RadioItem
            data-slot="dropdown-menu-radio-item"
            data-inset={inset}
            className={className}
            render={<PopupItem className={cn(inset && "pl-7")} />}
            closeOnClick={closeOnClick}
            {...props}
        >
            <PopupItemText>{children}</PopupItemText>
            <MenuPrimitive.RadioItemIndicator className="ml-auto flex items-center justify-center shrink-0">
                <PopupCheckIcon />
            </MenuPrimitive.RadioItemIndicator>
        </MenuPrimitive.RadioItem>
    )
}

function DropdownMenuSeparator(props: MenuPrimitive.Separator.Props) {
    return (
        <MenuPrimitive.Separator
            data-slot="dropdown-menu-separator"
            render={<PopupSeparator />}
            {...props}
        />
    )
}

export {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuLabel,
    DropdownMenuItem,
    DropdownMenuCheckboxItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSub,
    DropdownMenuSubTrigger,
    DropdownMenuSubContent,
    DropdownMenuSeparator,
}
