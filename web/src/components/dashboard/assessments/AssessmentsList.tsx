"use client";

import { AssessmentCard } from "@/components/dashboard/assessments/AssessmentCard";
import { AssessmentCardMenu } from "@/components/dashboard/assessments/AssessmentCardMenu";
import type { Assessment } from "@/services/assessments";
import type { Course } from "@/services/courses";

export interface AssessmentsListProps {
  assessments: Assessment[];
  selectedCourse?: Course | null;
  onEditAssessment: (assessmentId: string) => void;
  onDeleteAssessment: (assessmentId: string) => void;
}

export function AssessmentsList({
  assessments,
  selectedCourse = null,
  onEditAssessment,
  onDeleteAssessment,
}: AssessmentsListProps) {
  if (assessments.length === 0) {
    return (
      <div className="card-shell p-10 text-center text-secondary">
        {selectedCourse
          ? `No assessments for ${selectedCourse.code}.`
          : "No assessments yet."}
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {assessments.map((assessment) => (
        <AssessmentCard
          key={assessment.id}
          assessment={assessment}
          menu={
            <AssessmentCardMenu
              assessmentTitle={assessment.title}
              onEdit={() => onEditAssessment(assessment.id)}
              onDelete={() => onDeleteAssessment(assessment.id)}
            />
          }
        />
      ))}
    </ul>
  );
}
