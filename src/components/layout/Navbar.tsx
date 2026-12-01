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
    <header className="flex w-full items-center justify-end gap-4 px-6 py-4 lg:px-10">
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
