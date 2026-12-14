import { Suspense, type ReactNode } from "react";

import { Background } from "@/components/layout/Background";
import { BulkImportTrayView } from "@/components/layout/BulkImportTray";
import { Navbar } from "@/components/layout/Navbar";
import { getBulkImportJobs } from "@/services/imports";

async function BulkImportTray() {
  const jobs = await getBulkImportJobs();
  return <BulkImportTrayView initialJobs={jobs} />;
}

export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen flex flex-col">
      <Background />
      <Navbar />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-12 py-8">
        {children}
      </main>
      <Suspense fallback={null}>
        <BulkImportTray />
      </Suspense>
    </div>
  );
}
