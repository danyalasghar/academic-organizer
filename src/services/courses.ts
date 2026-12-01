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
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return;

  await supabase.from("courses").insert({
    user_id: user.id,
    code,
    name: name || null,
  });
}
