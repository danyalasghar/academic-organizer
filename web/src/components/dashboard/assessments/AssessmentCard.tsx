"use client";

import * as React from "react";
import { Calendar, CheckCircle2, Circle } from "lucide-react";

import { toggleAssessmentCompletedAction } from "@/actions/assessments";
import { Badge } from "@/components/ui/badge";
import { cn, formatDueDate } from "@/lib/utils";
import type { Assessment } from "@/services/assessments";

export interface AssessmentCardProps {
  assessment: Assessment;
  showCourseBadge?: boolean;
  menu?: React.ReactNode;
}

export function AssessmentCard({
  assessment,
  showCourseBadge = true,
  menu,
}: AssessmentCardProps) {
  const [isPending, startTransition] = React.useTransition();
  const completed = Boolean(assessment.is_completed);
  const StatusIcon = completed ? CheckCircle2 : Circle;

  const handleToggleCompleted = () => {
    startTransition(() =>
      toggleAssessmentCompletedAction(assessment.id, !completed)
    );
  };

  return (
    <li className="card-shell relative flex items-center justify-between gap-4 overflow-hidden px-3.75 py-4 hover:inset-ring-white/15">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={handleToggleCompleted}
          disabled={isPending}
          aria-label={
            completed
              ? `Mark ${assessment.title} as uncompleted`
              : `Mark ${assessment.title} as completed`
          }
          className="inline-flex shrink-0 items-center justify-center rounded-full cursor-pointer outline-none transition-opacity hover:opacity-80 focus-visible:focus-ring disabled:opacity-50"
        >
          <StatusIcon
            className={cn(
              "size-4.5 shrink-0",
              completed ? "text-success" : "text-muted"
            )}
            aria-hidden="true"
          />
        </button>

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

      <div className="flex shrink-0 items-center gap-4 text-sm text-secondary">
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

        {menu}
      </div>
    </li>
  );
}
