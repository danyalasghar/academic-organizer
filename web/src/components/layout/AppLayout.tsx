import type { ReactNode } from "react";
import { Background } from "./Background";
import { Navbar } from "./Navbar";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="relative min-h-screen flex flex-col">
      <Background />
      <Navbar />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-12 py-8">
        {children}
      </main>
    </div>
  );
}
