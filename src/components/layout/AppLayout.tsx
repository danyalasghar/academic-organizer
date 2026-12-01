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
      <main className="flex-1">{children}</main>
    </div>
  );
}
