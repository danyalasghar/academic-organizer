import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export interface Course {
  id: string;
  user_id: string;
  code: string;
  name: string | null;
  created_at: string | null;
}

export interface CreateCourseInput {
  code: string;
  name?: string | null;
}

export async function getCourses(): Promise<Course[]> {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase
    .from("courses")
    .select("id, user_id, code, name, created_at")
    .order("created_at", { ascending: false });

  return (data ?? []) as Course[];
}

export async function createCourse({ code, name }: CreateCourseInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  await supabase.from("courses").insert({
    user_id: user.id,
    code,
    name: name || null,
  });
}

export async function updateCourse(
  id: string,
  { code, name }: CreateCourseInput
) {
  const supabase = await createClient();
  await supabase
    .from("courses")
    .update({ code, name: name || null })
    .eq("id", id);
}

export async function deleteCourse(id: string) {
  const supabase = await createClient();
  await supabase.from("courses").delete().eq("id", id);
}
