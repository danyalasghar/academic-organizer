"use client";

import { ShineEffect } from "@/components/ui/effects/shine-effect";
import { cn } from "@/lib/utils";

export interface CourseFilterCardProps {
  title: string;
  assessmentCount: number;
  active: boolean;
  onClick: () => void;
}

export function CourseFilterCard({
  title,
  assessmentCount,
  active,
  onClick,
}: CourseFilterCardProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "group relative h-20 w-50 px-3.75 py-4 flex flex-col items-start justify-center gap-2.5 rounded-lg text-left cursor-pointer select-none outline-none backdrop-blur-xs transform-gpu transition-[box-shadow,background-color]",
        "focus-visible:focus-ring",
        active
          ? "bg-card-active inset-ring-2 inset-ring-accent"
          : "bg-card inset-ring-2 inset-ring-border hover:inset-ring-white/15"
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

      <span className="relative z-1 truncate leading-none text-base text-secondary">
        {assessmentCount} {assessmentCount === 1 ? "assessment" : "assessments"}
      </span>
    </button>
  );
}
