"use client";

import * as React from "react";

import { AssessmentsList } from "@/components/dashboard/assessments/AssessmentsList";
import { AddCourseCard } from "@/components/dashboard/courses/AddCourseCard";
import { CourseFilterCard } from "@/components/dashboard/courses/CourseFilterCard";
import { Separator } from "@/components/ui/separator";
import type { Assessment } from "@/services/assessments";
import type { Course } from "@/services/courses";

export interface AssessmentsViewProps {
  courses: Course[];
  assessments: Assessment[];
}

export function AssessmentsView({ courses, assessments }: AssessmentsViewProps) {
  const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);

  const countsByCourse = new Map<string, number>();

  for (const assessment of assessments) {
    countsByCourse.set(
      assessment.course_id,
      (countsByCourse.get(assessment.course_id) ?? 0) + 1
    );
  }

  const selectedCourse = selectedCourseId
    ? courses.find((course) => course.id === selectedCourseId) ?? null
    : null;

  const filteredAssessments = selectedCourseId
    ? assessments.filter(
      (assessment) => assessment.course_id === selectedCourseId
    )
    : assessments;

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
          />
        ))}

        <AddCourseCard />
      </div>

      <AssessmentsList
        assessments={filteredAssessments}
        selectedCourse={selectedCourse}
      />
    </div>
  );
}
