import type { ReactNode } from "react";

import { Background } from "@/components/layout/Background";

export default function PublicGroupLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen flex flex-col">
      <Background />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-12 py-8">
        {children}
      </main>
    </div>
  );
}
