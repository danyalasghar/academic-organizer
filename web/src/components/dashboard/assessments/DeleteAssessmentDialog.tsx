"use client";

import * as React from "react";

import { deleteAssessmentAction } from "@/actions/assessments";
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
import type { Assessment } from "@/services/assessments";

export interface DeleteAssessmentDialogProps {
  assessment: Assessment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteAssessmentDialog({
  assessment,
  open,
  onOpenChange,
}: DeleteAssessmentDialogProps) {
  const [isPending, startTransition] = React.useTransition();
  const [activeAssessment, setActiveAssessment] =
    React.useState<Assessment | null>(assessment);

  if (assessment && activeAssessment !== assessment) {
    setActiveAssessment(assessment);
  }

  const handleDelete = () => {
    if (!activeAssessment) return;

    startTransition(async () => {
      await deleteAssessmentAction(activeAssessment.id);
      onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Delete {activeAssessment?.title ?? "assessment"}?
          </DialogTitle>
          <DialogDescription>
            This will permanently remove this assessment.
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
            {isPending ? "Deleting..." : "Delete assessment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
