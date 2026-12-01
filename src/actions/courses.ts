"use server";

import { revalidatePath } from "next/cache";

import {
  createCourse,
  deleteCourse,
  updateCourse,
  type CreateCourseInput,
} from "@/services/courses";

export async function createCourseAction({ code, name }: CreateCourseInput) {
  const trimmedCode = code.trim();
  const trimmedName = name?.trim() || null;
  if (!trimmedCode) return;

  await createCourse({ code: trimmedCode, name: trimmedName });
  revalidatePath("/dashboard");
}

export async function updateCourseAction(
  id: string,
  { code, name }: CreateCourseInput
) {
  const trimmedCode = code.trim();
  const trimmedName = name?.trim() || null;
  if (!trimmedCode) return;

  await updateCourse(id, { code: trimmedCode, name: trimmedName });
  revalidatePath("/dashboard");
}

export async function deleteCourseAction(id: string) {
  await deleteCourse(id);
  revalidatePath("/dashboard");
}
