"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

export function AddCourseCard() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setError(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedCode = code.trim();
    const trimmedName = name.trim();

    if (!trimmedCode) {
      setError("Course code is required.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setError("You must be signed in to add a course.");
        return;
      }

      const { error: insertError } = await supabase.from("courses").insert({
        user_id: user.id,
        code: trimmedCode,
        name: trimmedName || null,
      });

      if (insertError) {
        setError(insertError.message);
        return;
      }

      setCode("");
      setName("");
      setOpen(false);
      router.refresh();
    } catch {
      setError("Failed to add course. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <button
            type="button"
            className="group relative flex w-50 shrink-0 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/15 bg-dialog/40 p-3.75 py-4 text-secondary cursor-pointer select-none outline-none backdrop-blur-sm transition-colors hover:border-white/30 hover:bg-dialog/70 hover:text-foreground focus-visible:focus-ring"
          />
        }
      >
        <Plus className="size-4.5 text-muted transition-colors group-hover:text-foreground" />
        <span className="text-sm font-medium leading-none">Add course</span>
      </DialogTrigger>

      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add course</DialogTitle>
            <DialogDescription>
              Create a new course to organize its assessments.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="gap-5">
            <Field>
              <FieldLabel htmlFor="course-code">Course code</FieldLabel>
              <Input
                id="course-code"
                placeholder="e.g. CS 101"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="course-name">Course name</FieldLabel>
              <Input
                id="course-name"
                placeholder="e.g. Intro to Computer Science"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSubmitting}
              />
            </Field>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </DialogBody>

          <DialogFooter>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isSubmitting}
                />
              }
            >
              Cancel
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Adding..." : "Add course"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
