"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

/**
 * When Firebase is configured, require sign-in (or guest if enabled)
 * for all routes except /login.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading, configured, guestMode } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/login";
  const allowed = Boolean(user) || guestMode || !configured;

  useEffect(() => {
    if (!configured || loading) return;
    if (!allowed && !isLogin) {
      router.replace("/login");
    } else if (allowed && isLogin && (user || guestMode)) {
      router.replace("/");
    }
  }, [configured, loading, allowed, isLogin, user, guestMode, router]);

  if (!configured) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-sm text-[var(--text-secondary)]">
        Connecting…
      </div>
    );
  }

  if (!allowed && !isLogin) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-sm text-[var(--text-secondary)]">
        Redirecting to sign in…
      </div>
    );
  }

  return <>{children}</>;
}
