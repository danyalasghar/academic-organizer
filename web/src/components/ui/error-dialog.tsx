"use client";

import type * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface ErrorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  actionLabel?: string;
  footer?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export function ErrorDialog({
  open,
  onOpenChange,
  title,
  description,
  actionLabel = "Got it",
  footer,
  className,
  children,
}: ErrorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("max-w-sm", className)}>
        <DialogHeader>
          <DialogTitle className="text-xl">{title}</DialogTitle>
          {description ? (
            <DialogDescription className="break-words">
              {description}
            </DialogDescription>
          ) : null}
        </DialogHeader>
        {children ? <DialogBody >{children}</DialogBody> : null}
        <DialogFooter >
          {footer ?? (
            <DialogClose
              render={
                <Button variant="secondary" className="w-full">
                  {actionLabel}
                </Button>
              }
            />
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
