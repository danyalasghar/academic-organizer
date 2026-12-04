import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  headerClassName?: string;
}

export function PageHeader({
  title,
  description,
  action,
  className,
  headerClassName,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4",
        className
      )}
    >
      <div className="flex flex-col gap-1">
        <h1 className={cn("text-4xl font-semibold tracking-h2 text-foreground", headerClassName)}>
          {title}
        </h1>
        {description && (
          <p className="text-sm text-secondary">{description}</p>
        )}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}
