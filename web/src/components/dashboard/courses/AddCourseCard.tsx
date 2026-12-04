"use client";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

export interface AddCourseCardProps {
  onClick: () => void;
}

export function AddCourseCard({ onClick }: AddCourseCardProps) {
  return (
    <Button
      type="button"
      variant="dashed"
      onClick={onClick}
      className="h-20 w-full flex-col gap-1.5 px-3.75 py-4"
    >
      <Plus className="size-5" aria-hidden="true" />
      <span className="font-medium leading-none">Add course</span>
    </Button>
  );
}
