"use client";

import * as React from "react";
import { FileText, Upload, X } from "lucide-react";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Course } from "@/services/courses";

export interface BulkImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courses: Course[];
  defaultCourseId?: string | null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function BulkImportDialog({
  open,
  onOpenChange,
  courses,
  defaultCourseId = null,
}: BulkImportDialogProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [courseId, setCourseId] = React.useState<string>(
    defaultCourseId ?? courses[0]?.id ?? ""
  );
  const [file, setFile] = React.useState<File | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [wasOpen, setWasOpen] = React.useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setCourseId(defaultCourseId ?? courses[0]?.id ?? "");
      setFile(null);
      setIsDragging(false);
    }
  }

  const selectedCourse = courses.find((course) => course.id === courseId);

  const handleSelectFile = (nextFile: File | null) => {
    setFile(nextFile);
    if (!nextFile && fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const droppedFile = event.dataTransfer.files?.[0] ?? null;
    if (droppedFile) {
      handleSelectFile(droppedFile);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!courseId || !file) return;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Bulk import assessments</DialogTitle>
            <DialogDescription>
              Upload a syllabus or schedule file to import assessments for a
              course.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="gap-5">
            <Field>
              <FieldLabel htmlFor="bulk-import-course">Course</FieldLabel>
              <Select
                value={courseId}
                onValueChange={(value) => {
                  if (value) setCourseId(value);
                }}
              >
                <SelectTrigger id="bulk-import-course">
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
              <FieldLabel htmlFor="bulk-import-file">File</FieldLabel>

              <input
                ref={fileInputRef}
                id="bulk-import-file"
                type="file"
                accept=".pdf,.docx,.txt,.csv,.png,.jpg,.jpeg"
                className="sr-only"
                onChange={(event) => {
                  handleSelectFile(event.target.files?.[0] ?? null);
                }}
              />

              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "rounded-lg border-2 border-dashed bg-input transition-colors",
                  isDragging
                    ? "border-accent-border bg-accent/10"
                    : "border-border hover:border-white/25"
                )}
              >
                {file ? (
                  <div className="flex items-center justify-between gap-3 px-3.5 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText
                        className="size-5 shrink-0 text-accent-text"
                        aria-hidden="true"
                      />
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate text-sm font-medium text-foreground">
                          {file.name}
                        </span>
                        <span className="text-xs text-muted">
                          {formatFileSize(file.size)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectFile(null)}
                      aria-label="Remove file"
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted cursor-pointer outline-none transition-colors hover:bg-white/10 hover:text-foreground focus-visible:focus-ring"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center gap-2 rounded-[inherit] px-4 py-8 text-center cursor-pointer select-none outline-none focus-visible:focus-ring"
                  >
                    <Upload
                      className="size-5 text-muted"
                      aria-hidden="true"
                    />
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium text-foreground">
                        Drop a file here, or click to browse
                      </span>
                      <span className="text-xs text-muted">
                        PDF, DOCX, CSV, TXT, or image
                      </span>
                    </div>
                  </button>
                )}
              </div>
            </Field>
          </DialogBody>

          <DialogFooter>
            <DialogClose
              render={<Button type="button" variant="secondary" />}
            >
              Cancel
            </DialogClose>
            <Button type="submit" disabled={!courseId || !file}>
              Import
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
