"use client";

import { useState, type ReactNode } from "react";
import SideNav from "@/components/SideNav";

interface AppShellProps {
  children: ReactNode;
  title?: string;
  wide?: boolean;
}

export default function AppShell({ children, title, wide = false }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-stone-50 lg:pl-64">
      <SideNav mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
          <div className="flex items-center gap-4 px-4 py-4 sm:px-6">
            <button
              type="button"
              className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-700 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              Menu
            </button>
            {title && <h1 className="text-lg font-semibold text-stone-900">{title}</h1>}
          </div>
        </header>

        <main
          className={`mx-auto w-full flex-1 px-4 py-8 sm:px-6 ${wide ? "max-w-6xl" : "max-w-4xl"}`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
