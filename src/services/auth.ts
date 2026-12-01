import { createClient } from "@/lib/supabase/client";

export interface SignInParams {
  email: string;
  password: string;
}

export interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
}

export async function signInWithEmail({ email, password }: SignInParams) {
  const supabase = createClient();
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signUpWithEmail({
  email,
  password,
  fullName,
}: SignUpParams) {
  const supabase = createClient();
  return supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
      data: {
        full_name: fullName,
      },
    },
  });
}

export async function signInWithGoogle(next = "/") {
  const supabase = createClient();
  const redirectUrl = new URL("/auth/callback", window.location.origin);
  if (next && next !== "/") {
    redirectUrl.searchParams.set("next", next);
  }

  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: redirectUrl.toString(),
    },
  });
}

export async function resetPasswordForEmail(email: string) {
  const supabase = createClient();
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/callback`,
  });
}

export async function signOut() {
  const supabase = createClient();
  return supabase.auth.signOut();
}
