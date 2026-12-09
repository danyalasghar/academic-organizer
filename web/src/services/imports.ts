import { createClient } from "@/lib/supabase/server";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export interface RequestBulkImportUploadInput {
  courseId: string;
  filename: string;
  contentType: string;
  fileSize: number;
}

export type RequestBulkImportUploadResult =
  | { uploadUrl: string; s3Key: string; error?: never }
  | { error: string; uploadUrl?: never; s3Key?: never };

export async function requestBulkImportUpload({
  courseId,
  filename,
  contentType,
  fileSize,
}: RequestBulkImportUploadInput): Promise<RequestBulkImportUploadResult> {
  if (!courseId || !filename) {
    return { error: "Course and file are required." };
  }

  if (fileSize <= 0 || fileSize > MAX_FILE_SIZE_BYTES) {
    return { error: "File must be between 1 byte and 10 MB." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to import files." };
  }

  const internalSecret = process.env.INTERNAL_API_SECRET;
  if (!internalSecret) {
    throw new Error("Internal API secret not configured.");
  }

  const apiBaseUrl = (
    process.env.IMPORT_API_URL ?? "http://127.0.0.1:8000"
  ).replace(/\/$/, "");

  try {
    const response = await fetch(`${apiBaseUrl}/imports/presign`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Internal-Secret": internalSecret,
      },
      body: JSON.stringify({
        user_id: user.id,
        course_id: courseId,
        filename,
        content_type: contentType || "application/octet-stream",
        file_size: fileSize,
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as {
        detail?: string;
      } | null;
      return {
        error:
          payload?.detail ??
          `Failed to prepare upload (status ${response.status}).`,
      };
    }

    const data = (await response.json()) as {
      upload_url: string;
      s3_key: string;
    };

    return {
      uploadUrl: data.upload_url,
      s3Key: data.s3_key,
    };
  } catch {
    return {
      error: "Could not reach the import service. Make sure it is running.",
    };
  }
}
