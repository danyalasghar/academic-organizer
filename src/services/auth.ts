import { createClient } from "@/lib/supabase/server";

export interface SignInParams {
  email: string;
  password: string;
}

export interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
}

function getSiteUrl() {
  const url =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.NEXT_PUBLIC_VERCEL_URL ??
    "http://localhost:3000";
  const normalized = url.startsWith("http") ? url : `https://${url}`;
  return normalized.replace(/\/$/, "");
}

export async function signInWithEmail({ email, password }: SignInParams) {
  const supabase = await createClient();
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signUpWithEmail({ email, password, fullName }: SignUpParams) {
  const supabase = await createClient();
  return supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${getSiteUrl()}/auth/callback`,
      data: {
        full_name: fullName,
      },
    },
  });
}

export async function signInWithGoogle(next = "/dashboard") {
  const supabase = await createClient();
  const redirectUrl = new URL("/auth/callback", getSiteUrl());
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
  const supabase = await createClient();
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${getSiteUrl()}/auth/callback`,
  });
}

export async function signOut() {
  const supabase = await createClient();
  return supabase.auth.signOut();
}
