"use client";

import * as React from "react";

import { updateAssessmentAction } from "@/actions/assessments";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Assessment } from "@/services/assessments";
import type { Course } from "@/services/courses";

export interface EditAssessmentDialogProps {
  assessment: Assessment | null;
  courses: Course[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditAssessmentDialog({
  assessment,
  courses,
  open,
  onOpenChange,
}: EditAssessmentDialogProps) {
  const [isPending, startTransition] = React.useTransition();
  const [activeAssessment, setActiveAssessment] =
    React.useState<Assessment | null>(assessment);
  const [courseId, setCourseId] = React.useState<string>(
    assessment?.course_id ?? ""
  );
  const [wasOpen, setWasOpen] = React.useState(open);

  if (assessment && activeAssessment !== assessment) {
    setActiveAssessment(assessment);
  }

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open && assessment) {
      setCourseId(assessment.course_id);
    }
  }

  const selectedCourse = courses.find((course) => course.id === courseId);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeAssessment) return;

    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("title") ?? "").trim();
    const category = String(formData.get("category") ?? "").trim();
    const dueDate = String(formData.get("dueDate") ?? "").trim();
    const weightRaw = String(formData.get("weightPercentage") ?? "").trim();
    const parsedWeight = weightRaw ? Number(weightRaw) : null;

    if (!courseId || !title) return;

    startTransition(async () => {
      await updateAssessmentAction(activeAssessment.id, {
        courseId,
        title,
        category: category || null,
        dueDate: dueDate || null,
        weightPercentage:
          parsedWeight !== null && !Number.isNaN(parsedWeight)
            ? parsedWeight
            : null,
      });
      onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form
          key={`${activeAssessment?.id ?? "edit"}-${activeAssessment?.title ?? ""}-${activeAssessment?.due_date ?? ""}-${activeAssessment?.weight_percentage ?? ""}-${activeAssessment?.category ?? ""}-${open}`}
          onSubmit={handleSubmit}
        >
          <DialogHeader>
            <DialogTitle>Edit assessment</DialogTitle>
            <DialogDescription>
              Update the details for this assessment.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="gap-5">
            <Field>
              <FieldLabel htmlFor="edit-assessment-course">Course</FieldLabel>
              <Select
                value={courseId}
                onValueChange={(value) => {
                  if (value) setCourseId(value);
                }}
                disabled={isPending}
              >
                <SelectTrigger id="edit-assessment-course">
                  <SelectValue>
                    {selectedCourse ? (
                      selectedCourse.code
                    ) : (
                      <span className="text-muted">Select a course</span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.code}
                      {course.name ? ` — ${course.name}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel htmlFor="edit-assessment-title">Title</FieldLabel>
              <Input
                id="edit-assessment-title"
                name="title"
                defaultValue={activeAssessment?.title ?? ""}
                placeholder="e.g. Midterm Exam"
                disabled={isPending}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="edit-assessment-category">
                Category
              </FieldLabel>
              <Input
                id="edit-assessment-category"
                name="category"
                defaultValue={activeAssessment?.category ?? ""}
                placeholder="e.g. Exam, Assignment, Lab"
                disabled={isPending}
              />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="edit-assessment-due-date">
                  Due date
                </FieldLabel>
                <Input
                  id="edit-assessment-due-date"
                  name="dueDate"
                  type="date"
                  defaultValue={activeAssessment?.due_date ?? ""}
                  disabled={isPending}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit-assessment-weight">
                  Weight (%)
                </FieldLabel>
                <Input
                  id="edit-assessment-weight"
                  name="weightPercentage"
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  defaultValue={
                    activeAssessment?.weight_percentage != null
                      ? String(activeAssessment.weight_percentage)
                      : ""
                  }
                  placeholder="e.g. 20"
                  disabled={isPending}
                />
              </Field>
            </div>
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
            <Button type="submit" disabled={isPending || !courseId}>
              {isPending ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
