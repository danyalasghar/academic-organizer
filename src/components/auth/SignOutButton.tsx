"use client";

import * as React from "react";
import { LogOut } from "lucide-react";

import { signOutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";

export function SignOutButton() {
  const [isPending, startTransition] = React.useTransition();

  return (
    <Button
      type="button"
      variant="secondary"
      onClick={() => startTransition(signOutAction)}
      disabled={isPending}
      className="gap-2"
    >
      <LogOut className="size-4 text-muted" aria-hidden="true" />
      {isPending ? "Signing out..." : "Sign out"}
    </Button>
  );
}
