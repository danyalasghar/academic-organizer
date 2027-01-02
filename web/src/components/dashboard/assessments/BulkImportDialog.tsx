"use client";

import * as React from "react";
import { XIcon } from "lucide-react";

import {
  createBulkImportJobAction,
  requestBulkImportUploadUrlAction,
} from "@/actions/imports";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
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
import { ErrorDialog } from "@/components/ui/error-dialog";
import { Field, FieldLabel, FieldTitle } from "@/components/ui/field";
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadList,
} from "@/components/ui/file-upload";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Course } from "@/services/courses";

const ACCEPTED_FILE_TYPES = ".pdf,.txt,.csv,.png,.jpg,.jpeg";
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export interface BulkImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courses: Course[];
  defaultCourseId?: string | null;
}

export function BulkImportDialog({
  open,
  onOpenChange,
  courses,
  defaultCourseId = null,
}: BulkImportDialogProps) {
  const [courseId, setCourseId] = React.useState<string>(
    defaultCourseId ?? courses[0]?.id ?? ""
  );
  const [files, setFiles] = React.useState<File[]>([]);
  const [isUploading, setIsUploading] = React.useState(false);
  const [errorOpen, setErrorOpen] = React.useState(false);
  const [errorDialog, setErrorDialog] = React.useState({ title: "", description: "" });
  const [wasOpen, setWasOpen] = React.useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setCourseId(defaultCourseId ?? courses[0]?.id ?? "");
      setFiles([]);
      setIsUploading(false);
      setErrorOpen(false);
    }
  }

  const selectedCourse = courses.find((course) => course.id === courseId);
  const file = files[0] ?? null;

  const showError = (title: string, description: string) => {
    setErrorDialog({ title, description });
    setErrorOpen(true);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!courseId || !file || isUploading) return;

    setIsUploading(true);

    try {
      const contentType = file.type || "application/octet-stream";
      const presignResult = await requestBulkImportUploadUrlAction({
        courseId,
        filename: file.name,
        contentType,
        fileSize: file.size,
      });

      if (!presignResult.ok) {
        showError("Import failed", presignResult.error);
        return;
      }

      const s3UploadResponse = await fetch(presignResult.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": contentType,
        },
        body: file,
      });

      if (!s3UploadResponse.ok) {
        showError(
          "Upload failed",
          "Failed to upload file. Please try again."
        );
        return;
      }

      const jobResult = await createBulkImportJobAction({
        courseId,
        s3Key: presignResult.s3Key,
        fileName: file.name,
        fileSize: file.size,
      });

      if (!jobResult.ok) {
        showError("Import failed", jobResult.error);
        return;
      }

      onOpenChange(false);
    } catch {
      showError(
        "Import failed",
        "An unexpected error occurred. Please try again."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isUploading) return;
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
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
              <FieldTitle>File</FieldTitle>

              <FileUpload
                accept={ACCEPTED_FILE_TYPES}
                multiple={false}
                maxSize={MAX_FILE_SIZE_BYTES}
                files={files}
                onFilesChange={setFiles}
              >
                <FileUploadDropzone title="Drop a file here or click to browse" />

                <FileUploadList

                  showHeader={false}>
                  {files.map((item, index) => (
                    <Attachment key={`${item.name}-${item.size}-${index}`}>
                      <AttachmentMedia file={item} />

                      <AttachmentContent>
                        <AttachmentTitle file={item} />
                        <AttachmentDescription file={item} />
                      </AttachmentContent>

                      <AttachmentActions>
                        <AttachmentAction
                          aria-label={`Remove ${item.name}`}
                          onClick={() =>
                            setFiles(files.filter((_, i) => i !== index))
                          }
                        >
                          <XIcon />
                        </AttachmentAction>
                      </AttachmentActions>
                    </Attachment>
                  ))}
                </FileUploadList>
              </FileUpload>
            </Field>
          </DialogBody>

          <DialogFooter>
            <DialogClose
              render={
                <Button type="button" variant="secondary" disabled={isUploading} />
              }
            >
              Cancel
            </DialogClose>
            <Button
              type="submit"
              disabled={!courseId || !file || isUploading}
            >
              {isUploading ? "Importing..." : "Import"}
            </Button>
          </DialogFooter>
        </form>

        <ErrorDialog
          open={errorOpen}
          onOpenChange={setErrorOpen}
          title={errorDialog.title}
          description={errorDialog.description}
        />
      </DialogContent>
    </Dialog>
  );
}
