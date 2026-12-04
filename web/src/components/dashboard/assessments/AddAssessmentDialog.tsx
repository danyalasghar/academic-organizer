"use client";

import * as React from "react";

import { createAssessmentAction } from "@/actions/assessments";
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
import type { Course } from "@/services/courses";

export interface AddAssessmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courses: Course[];
  defaultCourseId?: string | null;
}

export function AddAssessmentDialog({
  open,
  onOpenChange,
  courses,
  defaultCourseId = null,
}: AddAssessmentDialogProps) {
  const [isPending, startTransition] = React.useTransition();
  const initialCourseId = defaultCourseId ?? courses[0]?.id ?? "";
  const [courseId, setCourseId] = React.useState<string>(initialCourseId);
  const [wasOpen, setWasOpen] = React.useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setCourseId(defaultCourseId ?? courses[0]?.id ?? "");
    }
  }

  const selectedCourse = courses.find((course) => course.id === courseId);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const title = String(formData.get("title") ?? "").trim();
    const category = String(formData.get("category") ?? "").trim();
    const dueDate = String(formData.get("dueDate") ?? "").trim();
    const weightRaw = String(formData.get("weightPercentage") ?? "").trim();
    const parsedWeight = weightRaw ? Number(weightRaw) : null;

    if (!courseId || !title) return;

    startTransition(async () => {
      await createAssessmentAction({
        courseId,
        title,
        category: category || null,
        dueDate: dueDate || null,
        weightPercentage:
          parsedWeight !== null && !Number.isNaN(parsedWeight)
            ? parsedWeight
            : null,
      });
      form.reset();
      onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add assessment</DialogTitle>
            <DialogDescription>
              Add an assignment, lab, quiz, or exam to a course.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="gap-5">
            <Field>
              <FieldLabel htmlFor="assessment-course">Course</FieldLabel>
              <Select
                value={courseId}
                onValueChange={(value) => {
                  if (value) setCourseId(value);
                }}
                disabled={isPending}
              >
                <SelectTrigger id="assessment-course">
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
              <FieldLabel htmlFor="assessment-title">Title</FieldLabel>
              <Input
                id="assessment-title"
                name="title"
                placeholder="e.g. Midterm Exam"
                disabled={isPending}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="assessment-category">Category</FieldLabel>
              <Input
                id="assessment-category"
                name="category"
                placeholder="e.g. Exam, Assignment, Lab"
                disabled={isPending}
              />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="assessment-due-date">Due date</FieldLabel>
                <Input
                  id="assessment-due-date"
                  name="dueDate"
                  type="date"
                  disabled={isPending}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="assessment-weight">Weight (%)</FieldLabel>
                <Input
                  id="assessment-weight"
                  name="weightPercentage"
                  type="number"
                  min={0}
                  max={100}
                  step="any"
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
              {isPending ? "Adding..." : "Add assessment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
