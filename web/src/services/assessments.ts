import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export interface AssessmentCourse {
  code: string;
  name: string | null;
}

export interface Assessment {
  id: string;
  course_id: string;
  user_id: string;
  title: string;
  due_date: string | null;
  weight_percentage: number | null;
  category: string | null;
  is_completed: boolean | null;
  created_at: string | null;
  course: AssessmentCourse | null;
}

export interface CreateAssessmentInput {
  courseId: string;
  title: string;
  dueDate?: string | null;
  weightPercentage?: number | null;
  category?: string | null;
}

interface AssessmentRow extends Omit<Assessment, "course"> {
  courses: AssessmentCourse | AssessmentCourse[] | null;
}

export async function getAssessments(): Promise<Assessment[]> {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase
    .from("assessments")
    .select(
      "id, course_id, user_id, title, due_date, weight_percentage, category, is_completed, created_at, courses(code, name)"
    )
    .order("due_date", { ascending: true, nullsFirst: false });

  return ((data ?? []) as AssessmentRow[]).map(({ courses, ...rest }) => ({
    ...rest,
    course: Array.isArray(courses) ? (courses[0] ?? null) : courses,
  }));
}

export async function createAssessment({
  courseId,
  title,
  dueDate,
  weightPercentage,
  category,
}: CreateAssessmentInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  await supabase.from("assessments").insert({
    user_id: user.id,
    course_id: courseId,
    title,
    due_date: dueDate || null,
    weight_percentage: weightPercentage ?? null,
    category: category || null,
    is_completed: false,
  });
}

export async function updateAssessment(
  id: string,
  { courseId, title, dueDate, weightPercentage, category }: CreateAssessmentInput
) {
  const supabase = await createClient();
  await supabase
    .from("assessments")
    .update({
      course_id: courseId,
      title,
      due_date: dueDate || null,
      weight_percentage: weightPercentage ?? null,
      category: category || null,
    })
    .eq("id", id);
}

export async function toggleAssessmentCompleted(
  id: string,
  isCompleted: boolean
) {
  const supabase = await createClient();
  await supabase
    .from("assessments")
    .update({ is_completed: isCompleted })
    .eq("id", id);
}

export async function deleteAssessment(id: string) {
  const supabase = await createClient();
  await supabase.from("assessments").delete().eq("id", id);
}
