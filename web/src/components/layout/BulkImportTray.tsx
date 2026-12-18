"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";

import { deleteBulkImportJobAction } from "@/actions/imports";
import { useBulkUploadJobs } from "@/hooks/useBulkUploadJobs";
import { cn } from "@/lib/utils";
import type { BulkUploadJob, BulkUploadJobStatus } from "@/services/imports";
import { Button } from "../ui/button";
import { Indicator, IndicatorActive, IndicatorError } from "../ui/indicator";

interface BulkImportTrayViewProps {
  initialJobs: BulkUploadJob[];
}

interface ImportStep {
  status: BulkUploadJobStatus;
  labels: {
    active: string;
    done: string;
    error: string;
  };
}

const IMPORT_STEPS: ImportStep[] = [
  {
    status: "pending",
    labels: {
      active: "Waiting in Queue",
      done: "Waiting in Queue",
      error: "Failed to Queue",
    },
  },
  {
    status: "verifying",
    labels: {
      active: "Verifying File",
      done: "Verified Syllabus",
      error: "Verification Failed",
    },
  },
  {
    status: "processing",
    labels: {
      active: "Extracting Assessments",
      done: "Extracted Assessments",
      error: "Extraction Failed",
    },
  },
  {
    status: "ready",
    labels: {
      active: "Ready",
      done: "Ready to Review",
      error: "Import Failed",
    },
  },
];

const STEP_INDEX: Record<BulkUploadJobStatus, number> = {
  pending: 0,
  queued: 0,
  verifying: 1,
  processing: 2,
  ready: 3,
  completed: 3,
  failed: 0,
};

export function BulkImportTrayItem({ job }: { job: BulkUploadJob }) {
  const [isDismissing, startDismiss] = React.useTransition();

  const isJobReady = job.status === "ready";
  const isJobFailed = job.status === "failed";
  const currentStepIndex =
    STEP_INDEX[isJobFailed ? (job.failed_step ?? "failed") : job.status];

  const handleDismiss = () => {
    startDismiss(async () => {
      const result = await deleteBulkImportJobAction(job.id);
      if (!result.ok) {
        console.error("[BulkImportTray] Failed to delete job:", result.error);
      }
    });
  };

  return (
    <div className="card-shell flex flex-col gap-4 px-4 py-3.5">
      <div>
        <p className="truncate font-medium">{job.file_name}</p>
        {job.course && (
          <p className="truncate text-secondary">{job.course.code}</p>
        )}
      </div>

      <div className="mb-2 flex flex-col gap-3">
        {IMPORT_STEPS.map((step, index) => {
          const isCurrent = index === currentStepIndex;
          const isDone = index < currentStepIndex || isJobReady;
          const isFailed = isCurrent && isJobFailed;
          const isRunning = isCurrent && !isJobFailed && !isJobReady;
          const label = isDone
            ? step.labels.done
            : isFailed
              ? step.labels.error
              : step.labels.active;

          return (
            <div key={step.status} className="flex items-center gap-2.5">
              {isRunning ? (
                <span
                  aria-hidden="true"
                  className="inline-flex size-4 shrink-0 items-center justify-center"
                >
                  <Loader2 className="size-4.75 shrink-0 animate-spin text-accent-text" />
                </span>
              ) : (
                <Indicator className="bg-white/5">
                  {isDone ? <IndicatorActive /> : null}
                  {isFailed ? <IndicatorError /> : null}
                </Indicator>
              )}

              <p
                className={cn("leading-4 text-muted", {
                  "font-medium text-foreground": isCurrent,
                  "text-destructive": isFailed,
                })}
              >
                {label}
              </p>
            </div>
          );
        })}
      </div>

      {isJobFailed && job.error_message ? (
        <p className="text-sm text-destructive">{job.error_message}</p>
      ) : null}

      {isJobFailed ? (
        <Button
          type="button"
          variant="secondary"
          disabled={isDismissing}
          onClick={handleDismiss}
        >
          {isDismissing ? "Dismissing..." : "Dismiss"}
        </Button>
      ) : null}
    </div>
  );
}

export function BulkImportTrayView({ initialJobs }: BulkImportTrayViewProps) {
  const { jobs } = useBulkUploadJobs(initialJobs);

  if (jobs.length === 0) {
    return null;
  }

  return (
    <aside
      aria-label="Bulk import jobs"
      className="fixed right-6 bottom-6 z-50 flex w-84 flex-col gap-2.5"
    >
      {jobs.map((job) => (
        <BulkImportTrayItem key={job.id} job={job} />
      ))}
    </aside>
  );
}
