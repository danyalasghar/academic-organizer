import { Suspense } from "react";
import { connection } from "next/server";

import { SignOutButton } from "@/components/auth/SignOutButton";
import { createClient } from "@/lib/supabase/server";

async function NavbarAuth() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const displayName =
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name) ||
    user.email;

  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-end gap-4 px-12 py-4">
      {displayName && (
        <p className="text-sm text-secondary">Signed in as {displayName}</p>
      )}
      <SignOutButton />
    </header>
  );
}

export function Navbar() {
  return (
    <Suspense fallback={null}>
      <NavbarAuth />
    </Suspense>
  );
}
