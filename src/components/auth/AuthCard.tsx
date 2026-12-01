"use client";

import * as React from "react";
import { Mail, User } from "lucide-react";

import {
  resetPasswordAction,
  signInAction,
  signInWithGoogleAction,
  signUpAction,
} from "@/actions/auth";
import GoogleIcon from "@/assets/icons/google.svg?react";
import { Button } from "@/components/ui/button";
import { ShineEffect } from "@/components/ui/effects/shine-effect";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { PasswordInput } from "@/components/ui/password-input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function AuthCard() {
  const [mode, setMode] = React.useState<"signin" | "signup">("signin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const isBusy = isSubmitting || isGoogleLoading;

  const handleModeChange = (value: string) => {
    setMode(value as "signin" | "signup");
    setError(null);
    setNotice(null);
  };

  const handleSignIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setIsSubmitting(true);

    const result = await signInAction({ email, password });
    if (result?.error) {
      setError(result.error);
    }
    setIsSubmitting(false);
  };

  const handleSignUp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setIsSubmitting(true);

    const result = await signUpAction({ email, password, fullName });
    if (result?.error) {
      setError(result.error);
    } else if (result?.notice) {
      setNotice(result.notice);
    }
    setIsSubmitting(false);
  };

  const handleForgotPassword = async () => {
    setError(null);
    setNotice(null);
    setIsSubmitting(true);

    const result = await resetPasswordAction(email);
    if (result?.error) {
      setError(result.error);
    } else if (result?.notice) {
      setNotice(result.notice);
    }
    setIsSubmitting(false);
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setIsGoogleLoading(true);

    const result = await signInWithGoogleAction("/dashboard");
    if (result?.error) {
      setError(result.error);
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="relative w-full max-w-md overflow-hidden rounded-4xl bg-dialog p-6 shadow-2xl inset-ring inset-ring-dialog-border backdrop-blur-sm transform-gpu">
      <div
        aria-hidden="true"
        inert={true}
        className="pointer-events-none select-none absolute top-5 left-1/2 -translate-x-1/2 -translate-y-1/2 size-56 bg-white/5 blur-[100px]"
      />
      <ShineEffect opacity={0.3} />

      <div className="relative z-1 flex flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-semibold tracking-h2 text-foreground">
            {mode === "signin" ? "Welcome back" : "Create an account"}
          </h2>
          <p className="text-sm text-secondary">
            {mode === "signin"
              ? "Sign in to access your courses and schedule."
              : "Get started organizing your semester in seconds."}
          </p>
        </div>

        <Tabs value={mode} onValueChange={handleModeChange} className="gap-5">
          <TabsList>
            <TabsTrigger value="signin">Sign in</TabsTrigger>
            <TabsTrigger value="signup">Sign up</TabsTrigger>
          </TabsList>

          <TabsContent value="signin">
            <form onSubmit={handleSignIn} className="flex flex-col gap-6">
              <Field>
                <FieldLabel htmlFor="signin-email">Email</FieldLabel>
                <InputGroup>
                  <InputGroupAddon align="inline-start">
                    <Mail className="size-4 text-muted" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="signin-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@university.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isBusy}
                    required
                  />
                </InputGroup>
              </Field>

              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="signin-password">Password</FieldLabel>
                  <Button
                    type="button"
                    variant="link"
                    onClick={handleForgotPassword}
                    disabled={isBusy}
                    className="text-sm text-accent-text"
                  >
                    Forgot password?
                  </Button>
                </div>
                <PasswordInput
                  id="signin-password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isBusy}
                  required
                />
              </Field>

              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" className="text-sm text-success">
                  {notice}
                </p>
              )}

              <Button type="submit" disabled={isBusy} className="mt-2 w-full">
                {isSubmitting ? "Signing in..." : "Sign in"}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form onSubmit={handleSignUp} className="flex flex-col gap-6">
              <Field>
                <FieldLabel htmlFor="signup-name">Full name</FieldLabel>
                <InputGroup>
                  <InputGroupAddon align="inline-start">
                    <User className="size-4 text-muted" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Alex Morgan"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={isBusy}
                    required
                  />
                </InputGroup>
              </Field>

              <Field>
                <FieldLabel htmlFor="signup-email">Email</FieldLabel>
                <InputGroup>
                  <InputGroupAddon align="inline-start">
                    <Mail className="size-4 text-muted" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@university.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isBusy}
                    required
                  />
                </InputGroup>
              </Field>

              <Field>
                <FieldLabel htmlFor="signup-password">Password</FieldLabel>
                <PasswordInput
                  id="signup-password"
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isBusy}
                  minLength={6}
                  required
                />
              </Field>

              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" className="text-sm text-success">
                  {notice}
                </p>
              )}

              <Button type="submit" disabled={isBusy} className="mt-2 w-full">
                {isSubmitting ? "Creating account..." : "Create account"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="flex flex-col gap-4">
          <Separator variant="text">or</Separator>

          <Button
            type="button"
            variant="secondary"
            onClick={handleGoogleSignIn}
            disabled={isBusy}
            className="w-full gap-2"
          >
            <GoogleIcon className="size-4 shrink-0" aria-hidden="true" />
            {isGoogleLoading ? "Redirecting to Google..." : "Continue with Google"}
          </Button>
        </div>
      </div>
    </div>
  );
}
