"use client";

import type * as React from "react";

import { ShineEffect } from "@/components/ui/effects/shine-effect";
import { cn } from "@/lib/utils";

export interface CourseFilterCardProps {
  title: string;
  assessmentCount: number;
  active: boolean;
  onClick: () => void;
  menu?: React.ReactNode;
}

export function CourseFilterCard({
  title,
  assessmentCount,
  active,
  onClick,
  menu,
}: CourseFilterCardProps) {
  return (
    <div
      className={cn(
        "group relative h-20 w-50 shrink-0 rounded-lg backdrop-blur-xs transform-gpu transition-[box-shadow,background-color]",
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

      <button
        type="button"
        aria-pressed={active}
        onClick={onClick}
        className="relative z-1 flex size-full flex-col items-start justify-center gap-2.5 rounded-[inherit] px-3.75 py-4 text-left cursor-pointer select-none outline-none focus-visible:focus-ring"
      >
        <span
          className={cn(
            "w-full truncate leading-none! text-lg font-medium text-foreground",
          )}
        >
          {title}
        </span>

        <span className="w-full truncate leading-none text-base text-secondary">
          {assessmentCount} {assessmentCount === 1 ? "assessment" : "assessments"}
        </span>
      </button>

      {menu && <div className="absolute top-2.5 right-2 z-2">{menu}</div>}
    </div>
  );
}
