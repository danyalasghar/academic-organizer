"use client";

import { Plus } from "lucide-react";

export interface AddCourseCardProps {
  onClick: () => void;
}

export function AddCourseCard({ onClick }: AddCourseCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex h-20 w-50 shrink-0 flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-border bg-card px-3.75 py-4 text-muted cursor-pointer select-none outline-none backdrop-blur-xs transform-gpu transition-colors hover:border-white/30 hover:text-foreground focus-visible:focus-ring"
    >
      <Plus className="size-5 transition-colors group-hover:text-foreground" />
      <span className="font-medium leading-none">Add course</span>
    </button>
  );
}
