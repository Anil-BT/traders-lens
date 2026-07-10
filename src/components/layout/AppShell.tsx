"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ListOrdered,
  Plus,
  BarChart3,
  CalendarDays,
  Moon,
  Sun,
  LogOut,
  LogIn,
  Cloud,
  HardDrive,
  UserRound,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { useTrades } from "@/context/TradesContext";
import { clsx } from "@/lib/format";
import { LogoWordmark } from "@/components/brand/Logo";
import { DateRangeSelect } from "@/components/ui/DateRangeSelect";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/trades", label: "Trades", icon: ListOrdered },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggle } = useTheme();
  const { user, guestMode, signOut, configured, displayName } = useAuth();
  const { storageMode } = useTrades();
  const isLogin = pathname === "/login";

  return (
    <div className="min-h-screen flex flex-col">
      <header className="glass-nav sticky top-0 z-50">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8 min-w-0">
            <Link href="/" className="shrink-0 group" aria-label="Traders Lens home">
              <LogoWordmark />
            </Link>

            {!isLogin && (
              <nav className="hidden md:flex items-center gap-0.5">
                {NAV.map(({ href, label, icon: Icon }) => {
                  const active =
                    href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={clsx(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[0.8125rem] font-medium transition-colors",
                        active
                          ? "bg-[var(--bg-inset)] text-[var(--text)]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--bg-hover)]"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 opacity-70" strokeWidth={2} />
                      {label}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            {!isLogin && <DateRangeSelect />}

            {!isLogin && (
              <span
                className="hidden xl:inline-flex items-center gap-1 text-[0.7rem] font-medium text-[var(--text-tertiary)] px-1"
                title={
                  storageMode === "firestore"
                    ? "Synced to Firebase"
                    : "Stored in this browser only"
                }
              >
                {storageMode === "firestore" ? (
                  <Cloud className="h-3.5 w-3.5" />
                ) : (
                  <HardDrive className="h-3.5 w-3.5" />
                )}
                {storageMode === "firestore" ? "Cloud" : "Local"}
              </span>
            )}

            <button
              type="button"
              onClick={toggle}
              className="btn btn-ghost btn-icon"
              aria-label="Toggle theme"
              title={theme === "dark" ? "Light mode" : "Dark mode"}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {!isLogin && (
              <Link
                href="/profile"
                className="btn btn-ghost btn-sm hidden sm:inline-flex max-w-[160px]"
                title="Edit display name"
              >
                <UserRound className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{displayName}</span>
              </Link>
            )}

            {!isLogin && user && (
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={async () => {
                  await signOut();
                  window.location.href = configured ? "/login" : "/";
                }}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}

            {!isLogin && guestMode && configured && !user && (
              <Link href="/login" className="btn btn-secondary btn-sm">
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign in</span>
              </Link>
            )}

            {!isLogin && (
              <Link href="/trades/new" className="btn btn-primary btn-sm">
                <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span className="hidden sm:inline">Log trade</span>
              </Link>
            )}
          </div>
        </div>

        {!isLogin && (
          <nav className="md:hidden flex overflow-x-auto gap-1 px-3 pb-2.5 -mt-0.5 scrollbar-none">
            {NAV.map(({ href, label }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={clsx(
                    "px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap",
                    active
                      ? "bg-[var(--bg-inset)] text-[var(--text)]"
                      : "text-[var(--text-secondary)]"
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <main className="flex-1 mx-auto w-full max-w-[1400px] px-4 sm:px-6 py-8 sm:py-10">
        {children}
      </main>

      <footer className="border-t border-[var(--border)] py-6 text-center">
        <p className="text-xs text-[var(--text-tertiary)] tracking-wide">
          Traders Lens ·{" "}
          {storageMode === "firestore"
            ? "Synced with Firebase"
            : "Local browser storage"}
          {guestMode && configured ? " · Guest mode" : ""}
        </p>
      </footer>
    </div>
  );
}
