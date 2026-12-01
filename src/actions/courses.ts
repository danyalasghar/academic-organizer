"use server";

import { revalidatePath } from "next/cache";

import { createCourse, type CreateCourseInput } from "@/services/courses";

export async function createCourseAction({ code, name }: CreateCourseInput) {
  const trimmedCode = code.trim();
  const trimmedName = name?.trim() || null;
  if (!trimmedCode) return;

  await createCourse({ code: trimmedCode, name: trimmedName });
  revalidatePath("/dashboard");
}
