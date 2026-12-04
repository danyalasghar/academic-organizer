import { Suspense } from "react";

import { AssessmentsView } from "@/components/dashboard/AssessmentsView";
import { PageHeader } from "@/components/layout/PageHeader";
import { getAssessments } from "@/services/assessments";
import { getCourses } from "@/services/courses";

async function AssessmentsSection() {
  const [courses, assessments] = await Promise.all([
    getCourses(),
    getAssessments(),
  ]);

  return <AssessmentsView courses={courses} assessments={assessments} />;
}

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Courses & Assessments" />


      <Suspense fallback={null}>
        <AssessmentsSection />
      </Suspense>
    </div>
  );
}
