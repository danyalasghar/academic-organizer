"use server";

import { redirect } from "next/navigation";

import {
  resetPasswordForEmail,
  signInWithEmail,
  signInWithGoogle,
  signOut,
  signUpWithEmail,
  type SignInParams,
  type SignUpParams,
} from "@/services/auth";

export interface AuthActionResult {
  error?: string;
  notice?: string;
}

export async function signInAction(params: SignInParams): Promise<AuthActionResult> {
  const { error } = await signInWithEmail(params);
  if (error) {
    return { error: error.message };
  }

  redirect("/dashboard");
}

export async function signUpAction(params: SignUpParams): Promise<AuthActionResult> {
  const { data, error } = await signUpWithEmail(params);

  if (error) {
    return { error: error.message };
  }

  if (data.session) {
    redirect("/dashboard");
  }

  return {
    notice: "Check your email for a confirmation link to finish signing up.",
  };
}

export async function signInWithGoogleAction(next = "/dashboard"): Promise<AuthActionResult> {
  const { data, error } = await signInWithGoogle(next);

  if (error || !data.url) {
    return { error: error?.message ?? "Unable to start Google sign-in." };
  }

  redirect(data.url);
}

export async function resetPasswordAction(email: string): Promise<AuthActionResult> {
  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    return { error: "Enter your email address first to reset your password." };
  }

  const { error } = await resetPasswordForEmail(trimmedEmail);

  if (error) {
    return { error: error.message };
  }

  return { notice: "Password reset link sent. Check your inbox." };
}

export async function signOutAction() {
  await signOut();
  redirect("/");
}
