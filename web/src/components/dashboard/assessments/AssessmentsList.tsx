"use client";

import { Calendar, CheckCircle2, Circle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ShineEffect } from "@/components/ui/effects/shine-effect";
import { cn, formatDueDate } from "@/lib/utils";
import type { Assessment } from "@/services/assessments";
import type { Course } from "@/services/courses";

export interface AssessmentsListProps {
  assessments: Assessment[];
  selectedCourse?: Course | null;
}

function AssessmentRow({
  assessment,
  showCourseBadge,
}: {
  assessment: Assessment;
  showCourseBadge: boolean;
}) {
  const completed = Boolean(assessment.is_completed);
  const StatusIcon = completed ? CheckCircle2 : Circle;

  return (
    <li className="relative flex items-center justify-between gap-4 overflow-hidden rounded-2xl bg-dialog/90 px-5 py-4 inset-ring inset-ring-dialog-border backdrop-blur-sm transform-gpu">
      <ShineEffect opacity={0.18} />

      <div className="relative z-1 flex min-w-0 items-center gap-3">
        <StatusIcon
          className={cn(
            "size-4.5 shrink-0",
            completed ? "text-success" : "text-muted"
          )}
          aria-label={completed ? "Completed" : "Incomplete"}
        />

        <span
          className={cn(
            "truncate text-base font-medium",
            completed ? "text-muted line-through" : "text-foreground"
          )}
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

      <div className="relative z-1 flex shrink-0 items-center gap-4 text-sm text-secondary">
        {assessment.weight_percentage != null && (
          <span className="tabular-nums text-muted">
            {assessment.weight_percentage}%
          </span>
        )}

        {assessment.due_date && (
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="size-3.5 text-muted" aria-hidden="true" />
            {formatDueDate(assessment.due_date)}
          </span>
        )}
      </div>
    </li>
  );
}

export function AssessmentsList({
  assessments,
  selectedCourse = null,
}: AssessmentsListProps) {
  if (assessments.length === 0) {
    return (
      <div className="rounded-lg bg-card p-8 text-center text-secondary inset-ring-2 inset-ring-border">
        {selectedCourse
          ? `No assessments for ${selectedCourse.code} yet.`
          : "No assessments yet."}
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {assessments.map((assessment) => (
        <AssessmentRow
          key={assessment.id}
          assessment={assessment}
          showCourseBadge={!selectedCourse}
        />
      ))}
    </ul>
  );
}
