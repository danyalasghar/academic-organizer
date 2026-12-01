import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { AssessmentsDashboard } from "@/components/dashboard/AssessmentsDashboard";
import { createClient } from "@/lib/supabase/server";
import { getAssessments } from "@/services/assessments";
import { getCourses } from "@/services/courses";

async function DashboardContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const [{ courses, error: coursesError }, { assessments, error: assessmentsError }] =
    await Promise.all([getCourses(), getAssessments()]);

  const errorMessage = coursesError?.message ?? assessmentsError?.message ?? null;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-8 lg:px-12">
      <h1 className="text-3xl font-semibold tracking-h2 text-foreground sm:text-4xl">
        Assessments
      </h1>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl bg-dialog/90 p-5 text-sm text-destructive inset-ring inset-ring-destructive/25"
        >
          Failed to load dashboard data: {errorMessage}
        </div>
      ) : (
        <AssessmentsDashboard courses={courses} assessments={assessments} />
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-8 lg:px-12">
      <div className="h-10 w-52 animate-pulse rounded-lg bg-white/5" />
      <div className="flex gap-3 overflow-hidden">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-16 w-40 shrink-0 animate-pulse rounded-2xl bg-dialog/70 inset-ring inset-ring-dialog-border"
          />
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-16 animate-pulse rounded-2xl bg-dialog/70 inset-ring inset-ring-dialog-border"
          />
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
