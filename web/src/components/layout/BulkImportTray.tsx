"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type {
  BulkUploadJob,
  BulkUploadJobCourse,
  BulkUploadJobStatus,
} from "@/services/imports";
import { Indicator, IndicatorActive, IndicatorError } from "../ui/indicator";

interface BulkImportTrayViewProps {
  initialJobs: BulkUploadJob[];
}

interface ImportStep {
  status: BulkUploadJobStatus;
  activeLabel: string;
  doneLabel: string;
  errorLabel: string;
}

const IMPORT_STEPS: ImportStep[] = [
  {
    status: "pending",
    activeLabel: "Queueing File",
    doneLabel: "Queued File",
    errorLabel: "Failed to Queue",
  },
  {
    status: "verifying",
    activeLabel: "Verifying File",
    doneLabel: "Verified Syllabus",
    errorLabel: "Verification Failed",
  },
  {
    status: "processing",
    activeLabel: "Extracting Assessments",
    doneLabel: "Extracted Assessments",
    errorLabel: "Extraction Failed",
  },
  {
    status: "saving",
    activeLabel: "Saving Assessments",
    doneLabel: "Saved Assessments",
    errorLabel: "Failed to Save",
  },
  {
    status: "ready",
    activeLabel: "Ready",
    doneLabel: "Ready to Review",
    errorLabel: "Import Failed",
  },
];

function getStepState(
  jobStatus: BulkUploadJobStatus,
  failedStep: BulkUploadJobStatus | null,
  stepIndex: number
): "done" | "active" | "error" | "upcoming" {
  if (jobStatus === "completed") return "done";
  if (jobStatus === "ready") return stepIndex <= 4 ? "done" : "upcoming";
  if (jobStatus === "queued") return stepIndex === 0 ? "done" : "upcoming";

  if (jobStatus === "failed") {
    const normalizedFailedStep =
      failedStep === "queued" ? "pending" : failedStep;
    const failedIndex = IMPORT_STEPS.findIndex(
      (step) => step.status === normalizedFailedStep
    );
    if (failedIndex === -1) return stepIndex === 0 ? "error" : "upcoming";
    if (stepIndex < failedIndex) return "done";
    if (stepIndex === failedIndex) return "error";
    return "upcoming";
  }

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
    <div className="card-shell flex flex-col gap-4 px-4 py-3.5">
      <div>
        <p className="truncate font-medium">{job.file_name}</p>
        {job.course && (
          <p className="truncate text-secondary">{job.course.code}</p>
        )}
      </div>

      <div className="mb-2 flex flex-col gap-3">
        {IMPORT_STEPS.map((step, index) => {
          const state = getStepState(job.status, job.failed_step, index);
          const nextState = getStepState(
            job.status,
            job.failed_step,
            index + 1
          );
          const isLast = index === IMPORT_STEPS.length - 1;
          const isHighlighted =
            state === "active" ||
            state === "error" ||
            (state === "done" && (isLast || nextState === "upcoming"));
          const label =
            state === "done"
              ? step.doneLabel
              : state === "error"
                ? step.errorLabel
                : step.activeLabel;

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
                  {state === "error" ? <IndicatorError /> : null}
                </Indicator>
              )}

              <p
                className={cn(
                  "leading-4",
                  state === "error"
                    ? "font-medium text-destructive"
                    : isHighlighted
                      ? "font-medium text-foreground"
                      : "text-muted"
                )}
              >
                {label}
              </p>
            </div>
          );
        })}
      </div>

      {job.status === "failed" && job.error_message ? (
        <p className="text-xs text-destructive ">{job.error_message}</p>
      ) : null}
    </div>
  );
}

export function BulkImportTrayView({ initialJobs }: BulkImportTrayViewProps) {
  const [jobs, setJobs] = React.useState<BulkUploadJob[]>(initialJobs);
  const [prevInitialJobs, setPrevInitialJobs] = React.useState(initialJobs);

  if (prevInitialJobs !== initialJobs) {
    setPrevInitialJobs(initialJobs);
    setJobs(initialJobs);
  }

  React.useEffect(() => {
    const supabase = createClient();
    let isCancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const subscribeToJobs = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (isCancelled) return;

      if (session?.access_token) {
        await supabase.realtime.setAuth(session.access_token);
      }

      if (isCancelled) return;

      channel = supabase
        .channel("bulk-upload-jobs-tray")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "bulk_upload_jobs",
          },
          (payload) => {
            if (payload.eventType === "DELETE") {
              const deletedId = (payload.old as { id?: string }).id;
              if (!deletedId) return;
              setJobs((prev) => prev.filter((job) => job.id !== deletedId));
              return;
            }

            const nextJob = payload.new as BulkUploadJob;
            if (!nextJob?.id) return;

            if (nextJob.status === "completed") {
              setJobs((prev) => prev.filter((job) => job.id !== nextJob.id));
              return;
            }

            if (payload.eventType === "INSERT") {
              setJobs((prev) => {
                if (prev.some((job) => job.id === nextJob.id)) return prev;
                return [nextJob, ...prev];
              });

              void supabase
                .from("courses")
                .select("code, name")
                .eq("id", nextJob.course_id)
                .maybeSingle()
                .then(({ data }) => {
                  if (!data) return;
                  const course = data as BulkUploadJobCourse;
                  setJobs((prev) =>
                    prev.map((job) =>
                      job.id === nextJob.id ? { ...job, course } : job
                    )
                  );
                });
              return;
            }

            if (payload.eventType === "UPDATE") {
              setJobs((prev) =>
                prev.map((job) =>
                  job.id === nextJob.id
                    ? { ...nextJob, course: job.course ?? null }
                    : job
                )
              );
            }
          }
        )
        .subscribe((status, error) => {
          if (error) {
            console.error("[BulkImportTray] Realtime error:", status, error);
          }
        });
    };

    void subscribeToJobs();

    return () => {
      isCancelled = true;
      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, []);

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
