import { createClient } from "@/lib/supabase/server";

export interface Course {
  id: string;
  user_id: string;
  code: string;
  name: string | null;
  created_at: string | null;
}

export async function getCourses() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, user_id, code, name, created_at")
    .order("created_at", { ascending: false });

  return {
    courses: (data ?? []) as Course[],
    error,
  };
}
