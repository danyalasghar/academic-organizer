"use client";

import * as React from "react";

import { deleteCourseAction } from "@/actions/courses";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Course } from "@/services/courses";

export interface DeleteCourseDialogProps {
  course: Course | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: (courseId: string) => void;
}

export function DeleteCourseDialog({
  course,
  open,
  onOpenChange,
  onDeleted,
}: DeleteCourseDialogProps) {
  const [isPending, startTransition] = React.useTransition();
  const [activeCourse, setActiveCourse] = React.useState<Course | null>(course);

  if (course && activeCourse !== course) {
    setActiveCourse(course);
  }

  const handleDelete = () => {
    if (!activeCourse) return;
    const deletedId = activeCourse.id;

    startTransition(async () => {
      await deleteCourseAction(deletedId);
      onOpenChange(false);
      onDeleted?.(deletedId);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Delete {activeCourse?.code ?? "course"}?</DialogTitle>
          <DialogDescription>
            This will permanently delete this course and its assessments.
          </DialogDescription>
        </DialogHeader>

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
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending}
          >
            {isPending ? "Deleting..." : "Delete course"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
