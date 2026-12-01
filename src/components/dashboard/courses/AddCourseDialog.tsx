"use client";

import * as React from "react";

import { createCourseAction } from "@/actions/courses";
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
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export interface AddCourseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddCourseDialog({ open, onOpenChange }: AddCourseDialogProps) {
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const code = String(formData.get("code") ?? "").trim();
    const name = String(formData.get("name") ?? "").trim();
    if (!code) return;

    startTransition(async () => {
      await createCourseAction({ code, name: name || null });
      form.reset();
      onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add course</DialogTitle>
            <DialogDescription>
              Create a new course to organize its assessments.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="gap-5">
            <Field>
              <FieldLabel htmlFor="add-course-code">Course code</FieldLabel>
              <Input
                id="add-course-code"
                name="code"
                placeholder="e.g. CS 101"
                disabled={isPending}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="add-course-name">Course name</FieldLabel>
              <Input
                id="add-course-name"
                name="name"
                placeholder="e.g. Intro to Computer Science"
                disabled={isPending}
              />
            </Field>
          </DialogBody>

          <DialogFooter>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isPending}
                />
              }
            >
              Cancel
            </DialogClose>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Adding..." : "Add course"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
