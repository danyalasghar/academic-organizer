"use client";

import type { BulkUploadJob } from "@/services/imports";

interface BulkImportTrayViewProps {
  initialJobs: BulkUploadJob[];
}

export function BulkImportTrayView({ initialJobs }: BulkImportTrayViewProps) {
  if (initialJobs.length === 0) {
    return null;
  }

  return (
    <aside
      aria-label="Bulk import jobs"
      className="fixed right-6 bottom-6 z-50 w-80 rounded-lg border bg-background/95 p-3 shadow-lg backdrop-blur"
    >
      <p className="text-sm font-medium">Imports ({initialJobs.length})</p>
    </aside>
  );
}
