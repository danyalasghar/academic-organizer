"use client";

import { MoreVertical, Pencil, Trash2 } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";

export interface CourseCardMenuProps {
  courseCode: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function CourseCardMenu({
  courseCode,
  onEdit,
  onDelete,
}: CourseCardMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={`Options for ${courseCode}`}
            className="inline-flex size-6 items-center justify-center rounded-md text-muted cursor-pointer outline-none transition-colors hover:bg-white/10 hover:text-foreground focus-visible:focus-ring data-popup-open:bg-white/10 data-popup-open:text-foreground"
          />
        }
      >
        <MoreVertical className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={onEdit}>
          <Pencil />
          Edit course
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Trash2 />
          Delete course
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
