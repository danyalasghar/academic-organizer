"use client";

import * as React from "react";

import { updateCourseAction } from "@/actions/courses";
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
import type { Course } from "@/services/courses";

export interface EditCourseDialogProps {
  course: Course | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditCourseDialog({
  course,
  open,
  onOpenChange,
}: EditCourseDialogProps) {
  const [isPending, startTransition] = React.useTransition();
  const [activeCourse, setActiveCourse] = React.useState<Course | null>(course);

  if (course && activeCourse !== course) {
    setActiveCourse(course);
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeCourse) return;

    const formData = new FormData(event.currentTarget);
    const code = String(formData.get("code") ?? "").trim();
    const name = String(formData.get("name") ?? "").trim();
    if (!code) return;

    startTransition(async () => {
      await updateCourseAction(activeCourse.id, { code, name: name || null });
      onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form
          key={`${activeCourse?.id ?? "edit"}-${activeCourse?.code ?? ""}-${activeCourse?.name ?? ""}-${open}`}
          onSubmit={handleSubmit}
        >
          <DialogHeader>
            <DialogTitle>Edit course</DialogTitle>
            <DialogDescription>
              Update the code or name for this course.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="gap-5">
            <Field>
              <FieldLabel htmlFor="edit-course-code">Course code</FieldLabel>
              <Input
                id="edit-course-code"
                name="code"
                defaultValue={activeCourse?.code ?? ""}
                placeholder="e.g. CS 101"
                disabled={isPending}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="edit-course-name">Course name</FieldLabel>
              <Input
                id="edit-course-name"
                name="name"
                defaultValue={activeCourse?.name ?? ""}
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
              {isPending ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
