"use client";

import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import type { BulkUploadJob, BulkUploadJobStatus } from "@/services/imports";
import { Indicator, IndicatorActive } from "../ui/indicator";

interface BulkImportTrayViewProps {
  initialJobs: BulkUploadJob[];
}

interface ImportStep {
  status: BulkUploadJobStatus;
  activeLabel: string;
  doneLabel: string;
}

const IMPORT_STEPS: ImportStep[] = [
  { status: "pending", activeLabel: "Queueing File", doneLabel: "Queued File" },
  { status: "verifying", activeLabel: "Verifying File", doneLabel: "Verified Syllabus" },
  { status: "processing", activeLabel: "Extracting Assessments", doneLabel: "Extracted Assessments" },
  { status: "saving", activeLabel: "Saving Assessments", doneLabel: "Saved Assessments" },
  { status: "ready", activeLabel: "Ready", doneLabel: "Ready to Review" },
];

function getStepState(
  jobStatus: BulkUploadJobStatus,
  stepIndex: number
): "done" | "active" | "upcoming" {
  if (jobStatus === "completed") return "done";
  if (jobStatus === "ready") return stepIndex <= 4 ? "done" : "upcoming";
  if (jobStatus === "queued") return stepIndex === 0 ? "done" : "upcoming";

  const activeIndex = IMPORT_STEPS.findIndex(
    (step) => step.status === jobStatus
  );
  if (activeIndex === -1) return "upcoming";
  if (stepIndex < activeIndex) return "done";
  if (stepIndex === activeIndex) return "active";
  return "upcoming";
}

export function BulkImportTrayItem({ job }: { job: BulkUploadJob }) {

  return (
    <div className="card-shell flex flex-col gap-4 px-4 py-3.5 ">
      <div>
        <p className="truncate font-medium">{job.file_name}</p>
        {job.course && (
          <p className="truncate text-secondary">{job.course.code}</p>
        )}
      </div>

      <div className="mb-2 flex flex-col gap-3">
        {IMPORT_STEPS.map((step, index) => {
          const state = getStepState(job.status, index);
          const nextState = getStepState(job.status, index + 1);
          const isLast = index === IMPORT_STEPS.length - 1;
          const isHighlighted =
            state === "active" ||
            (state === "done" && (isLast || nextState === "upcoming"));
          const label =
            state === "done" ? step.doneLabel : step.activeLabel;

          return (
            <div key={step.status} className="flex items-center gap-2.5">
              {state === "active" ? (
                <span
                  aria-hidden="true"
                  className="inline-flex size-4 shrink-0 items-center justify-center"
                >
                  <Loader2 className="size-4.75 shrink-0 animate-spin text-accent-text" />
                </span>
              ) : (
                <Indicator className="bg-white/5">
                  {state === "done" ? <IndicatorActive /> : null}
                </Indicator>
              )}

              <p
                className={cn(
                  "leading-4",
                  isHighlighted ? "font-medium text-foreground" : "text-muted"
                )}
              >
                {label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BulkImportTrayView({ initialJobs }: BulkImportTrayViewProps) {
  if (initialJobs.length === 0) {
    return null;
  }

  return (
    <aside
      aria-label="Bulk import jobs"
      className="fixed right-6 bottom-6 z-50 flex w-84 flex-col gap-2.5"
    >
      {initialJobs.map((job) => (
        <BulkImportTrayItem key={job.id} job={job} />
      ))}
    </aside>
  );
}
