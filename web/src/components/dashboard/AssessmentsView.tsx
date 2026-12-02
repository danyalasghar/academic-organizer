"use client";

import * as React from "react";

import { AssessmentsList } from "@/components/dashboard/assessments/AssessmentsList";
import { AddCourseCard } from "@/components/dashboard/courses/AddCourseCard";
import { AddCourseDialog } from "@/components/dashboard/courses/AddCourseDialog";
import { CourseCardMenu } from "@/components/dashboard/courses/CourseCardMenu";
import { CourseFilterCard } from "@/components/dashboard/courses/CourseFilterCard";
import { DeleteCourseDialog } from "@/components/dashboard/courses/DeleteCourseDialog";
import { EditCourseDialog } from "@/components/dashboard/courses/EditCourseDialog";
import { Separator } from "@/components/ui/separator";
import type { Assessment } from "@/services/assessments";
import type { Course } from "@/services/courses";

export interface AssessmentsViewProps {
  courses: Course[];
  assessments: Assessment[];
}

type ActiveDialog =
  | { type: "add" }
  | { type: "edit"; courseId: string }
  | { type: "delete"; courseId: string }
  | null;

export function AssessmentsView({
  courses,
  assessments,
}: AssessmentsViewProps) {
  const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(
    null
  );
  const [activeDialog, setActiveDialog] = React.useState<ActiveDialog>(null);

  const courseById = React.useMemo(
    () => new Map(courses.map((course) => [course.id, course])),
    [courses]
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

  const selectedCourse = (selectedCourseId && courseById.get(selectedCourseId)) || null;

  const filteredAssessments = selectedCourseId
    ? assessments.filter(
      (assessment) => assessment.course_id === selectedCourseId
    )
    : assessments;

  const editingCourse = (activeDialog?.type === "edit" && courseById.get(activeDialog.courseId)) || null;

  const deletingCourse = (activeDialog?.type === "delete" && courseById.get(activeDialog.courseId)) || null;

  const handleDialogOpenChange = (open: boolean) => {
    if (!open) {
      setActiveDialog(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div
        role="group"
        aria-label="Filter assessments by course"
        className="flex items-stretch gap-3 overflow-x-auto p-1 -m-1"
      >
        <CourseFilterCard
          title="All courses"
          active={selectedCourseId === null}
          assessmentCount={assessments.length}
          onClick={() => setSelectedCourseId(null)}
        />

        <Separator orientation="vertical" className="my-1.5" />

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

        <AddCourseCard onClick={() => setActiveDialog({ type: "add" })} />
      </div>

      <AssessmentsList
        assessments={filteredAssessments}
        selectedCourse={selectedCourse}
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