import { connection } from "next/server";

import { requireEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const INTERNAL_SERVER_ERROR = "Internal server error. Please try again later.";
const JOB_SELECT_COLUMNS =
  "id, user_id, course_id, s3_key, file_name, file_size, status, failed_step, results, error_message, created_at, updated_at";

export interface RequestBulkImportUploadUrlInput {
  courseId: string;
  filename: string;
  contentType: string;
  fileSize: number;
}

export type RequestBulkImportUploadUrlResult =
  | { ok: true; uploadUrl: string; s3Key: string }
  | { ok: false; error: string };

export type BulkUploadJobStatus =
  | "pending"
  | "queued"
  | "verifying"
  | "processing"
  | "ready"
  | "completed"
  | "failed";

export interface BulkUploadJobCourse {
  code: string;
  name: string | null;
}

export interface BulkUploadJob {
  id: string;
  user_id: string;
  course_id: string;
  s3_key: string;
  file_name: string;
  file_size: number | null;
  status: BulkUploadJobStatus;
  failed_step: BulkUploadJobStatus | null;
  results: unknown;
  error_message: string | null;
  created_at: string;
  updated_at: string;
  course?: BulkUploadJobCourse | null;
}

interface BulkUploadJobRow extends Omit<BulkUploadJob, "course"> {
  courses: BulkUploadJobCourse | BulkUploadJobCourse[] | null;
}

export interface CreateBulkImportJobInput {
  courseId: string;
  s3Key: string;
  fileName: string;
  fileSize?: number | null;
}

export type CreateBulkImportJobResult =
  | { ok: true; job: BulkUploadJob }
  | { ok: false; error: string };

export type DeleteBulkImportJobResult =
  | { ok: true }
  | { ok: false; error: string };

export async function requestBulkImportUploadUrl({
  courseId,
  filename,
  contentType,
  fileSize,
}: RequestBulkImportUploadUrlInput): Promise<RequestBulkImportUploadUrlResult> {
  const trimmedCourseId = courseId.trim();
  const trimmedFilename = filename.trim();

  if (!trimmedCourseId) {
    return { ok: false, error: "Course is required." };
  }

  if (!trimmedFilename) {
    return { ok: false, error: "File is required." };
  }

  if (fileSize <= 0 || fileSize > MAX_FILE_SIZE_BYTES) {
    return { ok: false, error: "File must be betweefn 1 byte and 10 MB." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "You must be signed in to import files." };
  }

  try {
    const apiBaseUrl = requireEnv("IMPORT_API_URL");
    const internalSecret = requireEnv("INTERNAL_API_SECRET");

    const response = await fetch(`${apiBaseUrl}/imports/presign`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Internal-Secret": internalSecret,
      },
      body: JSON.stringify({
        user_id: user.id,
        course_id: trimmedCourseId,
        filename: trimmedFilename,
        content_type: contentType || "application/octet-stream",
        file_size: fileSize,
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as {
        detail?: unknown;
      } | null;

      if (response.status === 400 && typeof payload?.detail === "string") {
        return { ok: false, error: payload.detail };
      }


      if (response.status === 422) {
        console.error(
          "[imports] Import API validation error (422):",
          payload?.detail ?? null
        );
        return { ok: false, error: "Invalid file upload request." };
      }

      console.error(
        `[imports] Import API /imports/presign failed (status ${response.status}):`,
        payload?.detail ?? null
      );
      return { ok: false, error: INTERNAL_SERVER_ERROR };
    }

    const data = (await response.json()) as {
      upload_url?: string;
      s3_key?: string;
    };

    if (!data.upload_url || !data.s3_key) {
      console.error(
        "[imports] Import API /imports/presign returned incomplete response:",
        data
      );
      return { ok: false, error: INTERNAL_SERVER_ERROR };
    }

    return {
      ok: true,
      uploadUrl: data.upload_url,
      s3Key: data.s3_key,
    };
  } catch (err) {
    console.error("[imports] Failed to prepare bulk import upload:", err);
    return { ok: false, error: INTERNAL_SERVER_ERROR };
  }
}

export async function createBulkImportJob({
  courseId,
  s3Key,
  fileName,
  fileSize = null,
}: CreateBulkImportJobInput): Promise<CreateBulkImportJobResult> {
  const trimmedCourseId = courseId.trim();
  const trimmedS3Key = s3Key.trim();
  const trimmedFileName = fileName.trim();

  if (!trimmedCourseId) {
    return { ok: false, error: "Course is required." };
  }

  if (!trimmedS3Key) {
    return { ok: false, error: "File key is required." };
  }

  if (!trimmedFileName) {
    return { ok: false, error: "File name is required." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "You must be signed in to import files." };
  }

  const expectedPrefix = `imports/${user.id}/${trimmedCourseId}/`;
  if (!trimmedS3Key.startsWith(expectedPrefix)) {
    return { ok: false, error: "Invalid file key for this course." };
  }

  let apiBaseUrl: string;
  let internalSecret: string;
  try {
    apiBaseUrl = requireEnv("IMPORT_API_URL");
    internalSecret = requireEnv("INTERNAL_API_SECRET");
  } catch (error) {
    console.error("[imports] Import service configuration error:", error);
    return { ok: false, error: INTERNAL_SERVER_ERROR };
  }

  const { data, error } = await supabase
    .from("bulk_upload_jobs")
    .insert({
      user_id: user.id,
      course_id: trimmedCourseId,
      s3_key: trimmedS3Key,
      file_name: trimmedFileName,
      file_size: fileSize,
      status: "pending",
    })
    .select(JOB_SELECT_COLUMNS)
    .single();

  if (error || !data) {
    console.error("[imports] Failed to insert bulk_upload_jobs row:", error);
    return { ok: false, error: INTERNAL_SERVER_ERROR };
  }

  const deleteFailedJob = async () => {
    const { error: deleteError } = await supabase
      .from("bulk_upload_jobs")
      .delete()
      .eq("id", data.id);

    if (deleteError) {
      console.error(
        "[imports] Failed to delete bulk_upload_jobs row:",
        deleteError
      );
    }
  };

  try {
    const enqueueResponse = await fetch(`${apiBaseUrl}/imports/enqueue`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Internal-Secret": internalSecret,
      },
      body: JSON.stringify({
        job_id: data.id,
        user_id: user.id,
        course_id: trimmedCourseId,
        s3_key: trimmedS3Key,
      }),
      cache: "no-store",
    }
    );

    if (!enqueueResponse.ok) {
      const payload = (await enqueueResponse.json().catch(() => null)) as {
        detail?: unknown;
      } | null;
      console.error(
        `[imports] Import API /imports/enqueue failed (status ${enqueueResponse.status}):`,
        payload?.detail ?? null
      );
      await deleteFailedJob();
      return { ok: false, error: INTERNAL_SERVER_ERROR };
    }
  } catch (error) {
    console.error("[imports] Failed to reach import service for enqueue:", error);
    await deleteFailedJob();
    return { ok: false, error: INTERNAL_SERVER_ERROR };
  }

  const { data: queuedJob, error: updateError } = await supabase
    .from("bulk_upload_jobs")
    .update({ status: "queued" })
    .eq("id", data.id)
    .select(JOB_SELECT_COLUMNS)
    .single();

  if (updateError || !queuedJob) {
    console.error(
      "[imports] Failed to update bulk_upload_jobs status to queued:",
      updateError
    );
    await deleteFailedJob();
    return { ok: false, error: INTERNAL_SERVER_ERROR };
  }

  return { ok: true, job: queuedJob as BulkUploadJob };
}

export async function deleteBulkImportJob(
  jobId: string
): Promise<DeleteBulkImportJobResult> {
  const trimmedJobId = jobId.trim();

  if (!trimmedJobId) {
    return { ok: false, error: "Job ID is required." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "You must be signed in to delete jobs." };
  }

  const { error } = await supabase
    .from("bulk_upload_jobs")
    .delete()
    .eq("id", trimmedJobId)
    .eq("user_id", user.id)
    .eq("status", "failed");

  if (error) {
    console.error("[imports] Failed to delete bulk_upload_jobs row:", error);
    return { ok: false, error: INTERNAL_SERVER_ERROR };
  }

  return { ok: true };
}

export async function getBulkImportJobs(): Promise<BulkUploadJob[]> {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bulk_upload_jobs")
    .select(`${JOB_SELECT_COLUMNS}, courses(code, name)`)
    .neq("status", "completed")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[imports] Failed to fetch bulk_upload_jobs:", error);
    return [];
  }

  return ((data ?? []) as BulkUploadJobRow[]).map(({ courses, ...rest }) => ({
    ...rest,
    course: Array.isArray(courses) ? (courses[0] ?? null) : (courses ?? null),
  }));
}
