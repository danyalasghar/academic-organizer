import { Suspense } from "react";

import { AssessmentsSectionView } from "@/components/dashboard/AssessmentsSectionView";
import { getAssessments } from "@/services/assessments";
import { getCourses } from "@/services/courses";

async function AssessmentsSection() {
  const [courses, assessments] = await Promise.all([
    getCourses(),
    getAssessments(),
  ]);

  return <AssessmentsSectionView courses={courses} assessments={assessments} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <AssessmentsSection />
    </Suspense>
  );
}
