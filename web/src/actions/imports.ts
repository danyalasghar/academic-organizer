"use server";

import {
  requestBulkImportUpload,
  type RequestBulkImportUploadInput,
  type RequestBulkImportUploadResult,
} from "@/services/imports";

export async function requestBulkImportUploadAction(
  input: RequestBulkImportUploadInput
): Promise<RequestBulkImportUploadResult> {
  return requestBulkImportUpload(input);
}
