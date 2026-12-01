"use client";

import * as React from "react";
import { Plus } from "lucide-react";

import { createCourseAction } from "@/actions/courses";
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

export function AddCourseCard() {
  const [open, setOpen] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const code = String(formData.get("code") ?? "").trim();
    const name = String(formData.get("name") ?? "").trim();
    if (!code) return;

    startTransition(async () => {
      await createCourseAction({ code, name: name || null });
      form.reset();
      setOpen(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button
            type="button"
            className="group relative h-20 w-50 px-3.75 py-4 flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-border bg-card text-muted cursor-pointer select-none outline-none backdrop-blur-xs transform-gpu transition-colors hover:border-white/30 hover:text-foreground focus-visible:focus-ring"
          />
        }
      >
        <Plus className="size-5 transition-colors group-hover:text-foreground" />
        <span className="font-medium leading-none">Add course</span>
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
                name="code"
                placeholder="e.g. CS 101"
                disabled={isPending}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="course-name">Course name</FieldLabel>
              <Input
                id="course-name"
                name="name"
                placeholder="e.g. Intro to Computer Science"
                disabled={isPending}
              />
            </Field>
          </DialogBody>

          <DialogFooter>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isPending}
                />
              }
            >
              Cancel
            </DialogClose>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Adding..." : "Add course"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
