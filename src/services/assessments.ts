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

interface AssessmentRow extends Omit<Assessment, "course"> {
  courses: AssessmentCourse | AssessmentCourse[] | null;
}

export async function getAssessments() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assessments")
    .select(
      "id, course_id, user_id, title, due_date, weight_percentage, category, is_completed, created_at, courses(code, name)"
    )
    .order("due_date", { ascending: true, nullsFirst: false });

  const assessments: Assessment[] = ((data ?? []) as AssessmentRow[]).map(
    ({ courses, ...rest }) => ({
      ...rest,
      course: Array.isArray(courses) ? (courses[0] ?? null) : courses,
    })
  );

  return {
    assessments,
    error,
  };
}
