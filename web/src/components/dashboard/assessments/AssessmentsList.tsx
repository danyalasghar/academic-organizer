"use client";

import { Plus, Upload } from "lucide-react";

import { AssessmentCard } from "@/components/dashboard/assessments/AssessmentCard";
import { AssessmentCardMenu } from "@/components/dashboard/assessments/AssessmentCardMenu";
import { Button } from "@/components/ui/button";
import type { Assessment } from "@/services/assessments";
import type { Course } from "@/services/courses";

export interface AssessmentsListProps {
  assessments: Assessment[];
  selectedCourse?: Course | null;
  canAddAssessment?: boolean;
  onBulkImport: () => void;
  onAddAssessment: () => void;
  onEditAssessment: (assessmentId: string) => void;
  onDeleteAssessment: (assessmentId: string) => void;
}

export function AssessmentsList({
  assessments,
  selectedCourse = null,
  canAddAssessment = true,
  onBulkImport,
  onAddAssessment,
  onEditAssessment,
  onDeleteAssessment,
}: AssessmentsListProps) {
  return (
    <div className="flex flex-col gap-3">
      {assessments.length === 0 ? (
        <div className="card-shell p-10 text-center text-secondary">
          {selectedCourse
            ? `No assessments for ${selectedCourse.code}.`
            : "No assessments yet."}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {assessments.map((assessment) => (
            <AssessmentCard
              key={assessment.id}
              assessment={assessment}
              showCourseBadge={!selectedCourse}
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
      )}

      <div className="grid h-20 grid-cols-2 gap-3">
        <Button
          type="button"
          variant="dashed"
          disabled={!canAddAssessment}
          onClick={onBulkImport}
          className="w-full gap-2 px-4"
        >
          <Upload className="size-4" aria-hidden="true" />
          <span className="font-medium leading-none">
            Bulk import from file
          </span>
        </Button>

        <Button
          type="button"
          variant="dashed"
          disabled={!canAddAssessment}
          onClick={onAddAssessment}
          className="w-full gap-2 px-4"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span className="font-medium leading-none">Add assessment</span>
        </Button>
      </div>
    </div>
  );
}
