import type { ReactNode } from "react";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { AppShell } from "./AppShell";
import { SiteLayout } from "./SiteLayout";

/**
 * Library pages are public, but a signed-in reader stays inside the app shell
 * (top bar and tab bar) — the public marketing chrome there read as "you were
 * logged out" and dropped the tab bar the reader had just tapped.
 */
export function ReaderShell({ children }: { children: ReactNode }) {
  const { loading, userId } = useCurrentUser();
  if (loading) return <div className="min-h-screen bg-background">{children}</div>;
  return userId ? <AppShell>{children}</AppShell> : <SiteLayout>{children}</SiteLayout>;
}
