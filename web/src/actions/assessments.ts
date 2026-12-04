"use server";

import { revalidatePath } from "next/cache";

import {
  createAssessment,
  deleteAssessment,
  toggleAssessmentCompleted,
  updateAssessment,
  type CreateAssessmentInput,
} from "@/services/assessments";

export async function createAssessmentAction({
  courseId,
  title,
  dueDate,
  weightPercentage,
  category,
}: CreateAssessmentInput) {
  const trimmedTitle = title.trim();
  const trimmedCategory = category?.trim() || null;
  if (!courseId || !trimmedTitle) return;

  await createAssessment({
    courseId,
    title: trimmedTitle,
    dueDate: dueDate || null,
    weightPercentage: weightPercentage ?? null,
    category: trimmedCategory,
  });

  revalidatePath("/dashboard");
}

export async function updateAssessmentAction(
  id: string,
  { courseId, title, dueDate, weightPercentage, category }: CreateAssessmentInput
) {
  const trimmedTitle = title.trim();
  const trimmedCategory = category?.trim() || null;
  if (!courseId || !trimmedTitle) return;

  await updateAssessment(id, {
    courseId,
    title: trimmedTitle,
    dueDate: dueDate || null,
    weightPercentage: weightPercentage ?? null,
    category: trimmedCategory,
  });

  revalidatePath("/dashboard");
}

export async function toggleAssessmentCompletedAction(
  id: string,
  isCompleted: boolean
) {
  await toggleAssessmentCompleted(id, isCompleted);
  revalidatePath("/dashboard");
}

export async function deleteAssessmentAction(id: string) {
  await deleteAssessment(id);
  revalidatePath("/dashboard");
}
