"use client";

import type * as React from "react";

import { ShineEffect } from "@/components/ui/effects/shine-effect";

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
      data-active={active || undefined}
      className="card-shell group relative h-20 w-full hover:not-data-active:inset-ring-white/15"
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
        <span className="w-full truncate leading-none! text-lg font-medium text-foreground">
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
