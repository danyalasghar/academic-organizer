"use client";

import * as React from "react";
import { Plus, Upload } from "lucide-react";

import { AddAssessmentDialog } from "@/components/dashboard/assessments/AddAssessmentDialog";
import { AssessmentsList } from "@/components/dashboard/assessments/AssessmentsList";
import { BulkImportDialog } from "@/components/dashboard/assessments/BulkImportDialog";
import { DeleteAssessmentDialog } from "@/components/dashboard/assessments/DeleteAssessmentDialog";
import { EditAssessmentDialog } from "@/components/dashboard/assessments/EditAssessmentDialog";
import { AddCourseDialog } from "@/components/dashboard/courses/AddCourseDialog";
import { CourseCardMenu } from "@/components/dashboard/courses/CourseCardMenu";
import { CourseFilterCard } from "@/components/dashboard/courses/CourseFilterCard";
import { DeleteCourseDialog } from "@/components/dashboard/courses/DeleteCourseDialog";
import { EditCourseDialog } from "@/components/dashboard/courses/EditCourseDialog";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import type { Assessment } from "@/services/assessments";
import type { Course } from "@/services/courses";

export interface AssessmentsSectionViewProps {
  courses: Course[];
  assessments: Assessment[];
}

type ActiveDialog =
  | { type: "add" }
  | { type: "edit"; courseId: string }
  | { type: "delete"; courseId: string }
  | { type: "bulk-import" }
  | { type: "add-assessment" }
  | { type: "edit-assessment"; assessmentId: string }
  | { type: "delete-assessment"; assessmentId: string }
  | null;

export function AssessmentsSectionView({
  courses,
  assessments,
}: AssessmentsSectionViewProps) {
  const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(
    null
  );
  const [activeDialog, setActiveDialog] = React.useState<ActiveDialog>(null);

  const courseById = React.useMemo(
    () => new Map(courses.map((course) => [course.id, course])),
    [courses]
  );

  const assessmentById = React.useMemo(
    () => new Map(assessments.map((assessment) => [assessment.id, assessment])),
    [assessments]
  );

  const countsByCourse = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const assessment of assessments) {
      counts.set(
        assessment.course_id,
        (counts.get(assessment.course_id) ?? 0) + 1
      );
    }
    return counts;
  }, [assessments]);

  const selectedCourse =
    (selectedCourseId && courseById.get(selectedCourseId)) || null;

  const filteredAssessments = selectedCourseId
    ? assessments.filter(
      (assessment) => assessment.course_id === selectedCourseId
    )
    : assessments;

  const editingCourse =
    (activeDialog?.type === "edit" && courseById.get(activeDialog.courseId)) ||
    null;

  const deletingCourse =
    (activeDialog?.type === "delete" &&
      courseById.get(activeDialog.courseId)) ||
    null;

  const editingAssessment =
    (activeDialog?.type === "edit-assessment" &&
      assessmentById.get(activeDialog.assessmentId)) ||
    null;

  const deletingAssessment =
    (activeDialog?.type === "delete-assessment" &&
      assessmentById.get(activeDialog.assessmentId)) ||
    null;

  const handleDialogOpenChange = (open: boolean) => {
    if (!open) {
      setActiveDialog(null);
    }
  };

  const canAddAssessment = courses.length > 0;

  return (
    <div className="flex flex-col gap-15">
      <PageHeader
        title="Courses & Assessments"
        description="Track, manage, and import your academic deliverables."
        action={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={!canAddAssessment}
              onClick={() => setActiveDialog({ type: "bulk-import" })}
            >
              <Upload className="size-4" aria-hidden="true" />
              Bulk upload
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={() => setActiveDialog({ type: "add" })}
            >
              <Plus className="size-4" aria-hidden="true" />
              Add course
            </Button>

            <Button
              type="button"
              variant="primary"
              disabled={!canAddAssessment}
              onClick={() => setActiveDialog({ type: "add-assessment" })}
            >
              <Plus className="size-4" aria-hidden="true" />
              Add assessment
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-5">
        <div
          role="group"
          aria-label="Filter assessments by course"
          className="grid grid-cols-5 gap-3"
        >
          <CourseFilterCard
            title="All courses"
            active={selectedCourseId === null}
            assessmentCount={assessments.length}
            onClick={() => setSelectedCourseId(null)}
          />

          {courses.map((course) => (
            <CourseFilterCard
              key={course.id}
              title={course.code}
              active={selectedCourseId === course.id}
              assessmentCount={countsByCourse.get(course.id) ?? 0}
              onClick={() => setSelectedCourseId(course.id)}
              menu={
                <CourseCardMenu
                  courseCode={course.code}
                  onEdit={() =>
                    setActiveDialog({ type: "edit", courseId: course.id })
                  }
                  onDelete={() =>
                    setActiveDialog({ type: "delete", courseId: course.id })
                  }
                />
              }
            />
          ))}
        </div>

        <AssessmentsList
          assessments={filteredAssessments}
          selectedCourse={selectedCourse}
          onEditAssessment={(assessmentId) =>
            setActiveDialog({ type: "edit-assessment", assessmentId })
          }
          onDeleteAssessment={(assessmentId) =>
            setActiveDialog({ type: "delete-assessment", assessmentId })
          }
        />
      </div>

      <BulkImportDialog
        open={activeDialog?.type === "bulk-import"}
        onOpenChange={handleDialogOpenChange}
        courses={courses}
        defaultCourseId={selectedCourseId}
      />

      <AddAssessmentDialog
        open={activeDialog?.type === "add-assessment"}
        onOpenChange={handleDialogOpenChange}
        courses={courses}
        defaultCourseId={selectedCourseId}
      />

      <EditAssessmentDialog
        open={activeDialog?.type === "edit-assessment"}
        onOpenChange={handleDialogOpenChange}
        assessment={editingAssessment}
        courses={courses}
      />

      <DeleteAssessmentDialog
        open={activeDialog?.type === "delete-assessment"}
        onOpenChange={handleDialogOpenChange}
        assessment={deletingAssessment}
      />

      <AddCourseDialog
        open={activeDialog?.type === "add"}
        onOpenChange={handleDialogOpenChange}
      />

      <EditCourseDialog
        open={activeDialog?.type === "edit"}
        onOpenChange={handleDialogOpenChange}
        course={editingCourse}
      />

      <DeleteCourseDialog
        open={activeDialog?.type === "delete"}
        onOpenChange={handleDialogOpenChange}
        course={deletingCourse}
        onDeleted={(deletedId) => {
          if (selectedCourseId === deletedId) {
            setSelectedCourseId(null);
          }
        }}
      />
    </div>
  );
}
