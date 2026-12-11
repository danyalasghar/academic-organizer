"use client";

import * as React from "react";
import { Calendar, CheckCircle2, Circle } from "lucide-react";

import { toggleAssessmentCompletedAction } from "@/actions/assessments";
import { Badge } from "@/components/ui/badge";
import { cn, formatDueDate } from "@/lib/utils";
import type { Assessment } from "@/services/assessments";

export interface AssessmentCardProps {
  assessment: Assessment;
  menu?: React.ReactNode;
}

export function AssessmentCard({ assessment, menu }: AssessmentCardProps) {
  const [isPending, startTransition] = React.useTransition();
  const completed = Boolean(assessment.is_completed);
  const StatusIcon = completed ? CheckCircle2 : Circle;

  const courseLabel = assessment.course
    ? assessment.course.name
      ? `${assessment.course.code}: ${assessment.course.name}`
      : assessment.course.code
    : null;

  const handleToggleCompleted = () => {
    startTransition(() =>
      toggleAssessmentCompletedAction(assessment.id, !completed)
    );
  };

  return (
    <li className="card-shell relative flex items-center justify-between gap-4 overflow-hidden px-4 py-4 hover:inset-ring-white/15">
      <div className="flex min-w-0 items-center gap-4">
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

          <div className="flex min-w-0 flex-col gap-2">
            <span
              className={cn(
                "truncate text-lg font-medium leading-none",
                completed ? "text-muted line-through" : "text-foreground"
              )}
            >
              {assessment.title}
            </span>

            {courseLabel && (
              <span className="truncate leading-none text-secondary">
                {courseLabel}
              </span>
            )}
          </div>
        </div>

        {(assessment.category || assessment.weight_percentage != null) && (
          <div className="flex shrink-0 items-center gap-2">
            {assessment.category && (
              <Badge variant="accent" size="base">
                {assessment.category}
              </Badge>
            )}

            {assessment.weight_percentage != null && (
              <Badge variant="flat" size="base" className="tabular-nums">
                Weight: {assessment.weight_percentage}%
              </Badge>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-4">
        {assessment.due_date && (
          <span className="inline-flex items-center gap-2 whitespace-nowrap text-secondary">
            <Calendar className="size-4 shrink-0 text-muted" aria-hidden="true" />
            Due: {formatDueDate(assessment.due_date)}
          </span>
        )}

        {menu}
      </div>
    </li>
  );
}
