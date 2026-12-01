"use client";

import * as React from "react";
import { Calendar, CheckCircle2, Circle } from "lucide-react";

import { AddCourseCard } from "@/components/dashboard/AddCourseCard";
import { Badge } from "@/components/ui/badge";
import { ShineEffect } from "@/components/ui/effects/shine-effect";
import { cn } from "@/lib/utils";
import type { Assessment } from "@/services/assessments";
import type { Course } from "@/services/courses";

interface AssessmentsDashboardProps {
  courses: Course[];
  assessments: Assessment[];
}

function formatDueDate(dateString: string): string {
  const parts = dateString.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return dateString;
  }
  const [year, month, day] = parts;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function FilterCard({
  active,
  title,
  subtitle,
  onClick,
}: {
  active: boolean;
  title: string;
  subtitle?: string | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "group relative flex shrink-0 w-50 p-3.75 py-4 flex-col gap-2.5 justify-between overflow-hidden rounded-lg  text-left cursor-pointer select-none outline-none backdrop-blur-sm transform-gpu transition-[box-shadow,background-color]",
        "focus-visible:focus-ring",
        active
          ? "bg-card-active inset-ring-2 inset-ring-accent"
          : "bg-dialog/85 inset-ring inset-ring-dialog-border hover:inset-ring-white/15"
      )}
    >
      <ShineEffect
        originX={10}
        originY={0}
        start={20}
        end={120}
        borderWidth={2}
        className={active ? "opacity-25" : "opacity-0"}
      />

      <span className="relative z-1 truncate leading-none text-lg font-medium text-foreground">
        {title}
      </span>

      {subtitle && (
        <span className="relative z-1 truncate leading-none text-base text-secondary">
          {subtitle}
        </span>
      )}
    </button>
  );
}

function AssessmentRow({
  assessment,
  showCourseBadge,
}: {
  assessment: Assessment;
  showCourseBadge: boolean;
}) {
  const completed = Boolean(assessment.is_completed);

  return (
    <li className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl bg-dialog/90 px-5 py-4 inset-ring inset-ring-dialog-border backdrop-blur-sm transform-gpu">
      <ShineEffect opacity={0.18} />

      <div className="relative z-1 flex min-w-0 items-center gap-3">
        {completed ? (
          <CheckCircle2
            className="size-4.5 shrink-0 text-success"
            aria-label="Completed"
          />
        ) : (
          <Circle
            className="size-4.5 shrink-0 text-muted"
            aria-label="Incomplete"
          />
        )}

        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <span
            className={
              completed
                ? "text-base font-medium text-muted line-through"
                : "text-base font-medium text-foreground"
            }
          >
            {assessment.title}
          </span>

          {showCourseBadge && assessment.course?.code && (
            <Badge variant="accent" size="xs">
              {assessment.course.code}
            </Badge>
          )}

          {assessment.category && (
            <Badge variant="slate" size="xs">
              {assessment.category}
            </Badge>
          )}
        </div>
      </div>

      <div className="relative z-1 flex items-center gap-4 text-sm text-secondary">
        {assessment.weight_percentage != null && (
          <span className="tabular-nums text-muted">
            {assessment.weight_percentage}%
          </span>
        )}

        {assessment.due_date && (
          <span className="inline-flex items-center gap-1.5 text-secondary">
            <Calendar className="size-3.5 text-muted" aria-hidden="true" />
            {formatDueDate(assessment.due_date)}
          </span>
        )}
      </div>
    </li>
  );
}

export function AssessmentsDashboard({
  courses,
  assessments,
}: AssessmentsDashboardProps) {
  const [selectedCourseId, setSelectedCourseId] = React.useState<string>("all");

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

  const selectedCourse = React.useMemo(
    () => courses.find((course) => course.id === selectedCourseId) ?? null,
    [courses, selectedCourseId]
  );

  const filteredAssessments = React.useMemo(
    () =>
      selectedCourseId === "all"
        ? assessments
        : assessments.filter(
          (assessment) => assessment.course_id === selectedCourseId
        ),
    [assessments, selectedCourseId]
  );

  return (
    <div className="flex flex-col gap-6">
      <div
        role="group"
        aria-label="Filter assessments by course"
        className="flex items-stretch gap-3 overflow-x-auto p-1 -m-1"
      >
        <FilterCard
          active={selectedCourseId === "all"}
          title="All courses"
          subtitle={`${assessments.length} ${assessments.length === 1 ? "assessment" : "assessments"}`}
          onClick={() => setSelectedCourseId("all")}
        />

        <div
          aria-hidden="true"
          className="my-1.5 w-px shrink-0 self-stretch bg-white/10"
        />

        {courses.map((course) => {
          const courseCount = countsByCourse.get(course.id) ?? 0;
          return (
            <FilterCard
              key={course.id}
              active={selectedCourseId === course.id}
              title={course.code}
              subtitle={`${courseCount} ${courseCount === 1 ? "assessment" : "assessments"}`}
              onClick={() => setSelectedCourseId(course.id)}
            />
          );
        })}

        <AddCourseCard />
      </div>

      {filteredAssessments.length === 0 ? (
        <div className="rounded-2xl bg-dialog/90 p-8 text-center text-secondary inset-ring inset-ring-dialog-border">
          {selectedCourse
            ? `No assessments for ${selectedCourse.code} yet.`
            : "No assessments yet."}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {filteredAssessments.map((assessment) => (
            <AssessmentRow
              key={assessment.id}
              assessment={assessment}
              showCourseBadge={selectedCourseId === "all"}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
