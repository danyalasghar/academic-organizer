"use server";

import { revalidatePath } from "next/cache";

import {
  createBulkImportJob,
  requestBulkImportUploadUrl,
  type CreateBulkImportJobInput,
  type CreateBulkImportJobResult,
  type RequestBulkImportUploadUrlInput,
  type RequestBulkImportUploadUrlResult,
} from "@/services/imports";

export async function requestBulkImportUploadUrlAction(input: RequestBulkImportUploadUrlInput): Promise<RequestBulkImportUploadUrlResult> {
  return requestBulkImportUploadUrl(input);
}

export async function createBulkImportJobAction(input: CreateBulkImportJobInput): Promise<CreateBulkImportJobResult> {
  const result = await createBulkImportJob(input);
  if (result.ok) {
    revalidatePath("/dashboard");
  }
  return result;
}
