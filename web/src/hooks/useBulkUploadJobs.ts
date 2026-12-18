"use client";

import * as React from "react";

import { createClient } from "@/lib/supabase/client";
import type { BulkUploadJob, BulkUploadJobCourse } from "@/services/imports";

export interface UseBulkUploadJobsResult {
  jobs: BulkUploadJob[];
}

export function useBulkUploadJobs(
  initialJobs: BulkUploadJob[]
): UseBulkUploadJobsResult {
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
        .on<BulkUploadJob>(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "bulk_upload_jobs",
          },
          (payload) => {
            if (payload.eventType === "DELETE") {
              const deletedId = payload.old.id;
              if (!deletedId) return;
              setJobs((prev) => prev.filter((job) => job.id !== deletedId));
              return;
            }

            const nextJob = payload.new;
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
                  if (isCancelled || !data) return;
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
            console.error("[useBulkUploadJobs] Realtime error:", status, error);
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

  return { jobs };
}
