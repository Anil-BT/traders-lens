"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { LogoMark } from "@/components/brand/Logo";
import { isFirebaseConfigured } from "@/lib/firebase";

type Mode = "signin" | "signup";

function friendlyAuthError(code: string): string {
  switch (code) {
    case "auth/invalid-email":
      return "That email address looks invalid.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Incorrect email or password.";
    case "auth/email-already-in-use":
      return "An account already exists with this email.";
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/popup-closed-by-user":
      return "Google sign-in was cancelled.";
    case "auth/operation-not-allowed":
      return "This sign-in method is disabled in Firebase Console.";
    case "auth/unauthorized-domain":
      return "Add this domain under Firebase Auth → Settings → Authorized domains.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export function LoginForm() {
  const {
    signInEmail,
    signUpEmail,
    signInGoogle,
    enterGuestMode,
    configured,
  } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const guestAllowed =
    !isFirebaseConfigured() ||
    process.env.NEXT_PUBLIC_ALLOW_LOCAL_GUEST === "true";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signin") {
        await signInEmail(email.trim(), password);
      } else {
        await signUpEmail(email.trim(), password, name);
      }
      window.location.href = "/";
    } catch (err: unknown) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: string }).code)
          : "";
      setError(friendlyAuthError(code));
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    setError(null);
    setBusy(true);
    try {
      await signInGoogle();
      window.location.href = "/";
    } catch (err: unknown) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: string }).code)
          : "";
      setError(friendlyAuthError(code));
    } finally {
      setBusy(false);
    }
  }

  if (!configured) {
    return (
      <div className="card p-8 max-w-md w-full text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--text)] text-[var(--text-inverse)]">
          <LogoMark size={28} />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Firebase not configured</h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Copy <code className="text-xs">.env.example</code> to{" "}
          <code className="text-xs">.env.local</code>, paste your web app keys
          from the Firebase Console, then restart the dev server.
        </p>
        <a href="/" className="btn btn-primary">
          Continue offline (IndexedDB)
        </a>
      </div>
    );
  }

  return (
    <div className="card p-8 max-w-md w-full space-y-6">
      <div className="text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--text)] text-[var(--text-inverse)]">
          <LogoMark size={28} />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {mode === "signin" ? "Sign in to Traders Lens" : "Create your account"}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Your journal syncs securely with Firebase across devices.
          </p>
        </div>
      </div>

      <div className="segmented w-full flex!">
        <button
          type="button"
          className={`flex-1 ${mode === "signin" ? "active" : ""}`}
          onClick={() => setMode("signin")}
        >
          Sign in
        </button>
        <button
          type="button"
          className={`flex-1 ${mode === "signup" ? "active" : ""}`}
          onClick={() => setMode("signup")}
        >
          Sign up
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        {mode === "signup" && (
          <div>
            <label className="label">Name</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Optional"
              autoComplete="name"
            />
          </div>
        )}
        <div>
          <label className="label">Email</label>
          <input
            className="input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </div>
        <div>
          <label className="label">Password</label>
          <input
            className="input"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
          />
        </div>

        {error && (
          <div
            className="rounded-xl px-4 py-3 text-sm"
            style={{ background: "var(--loss-soft)", color: "var(--loss)" }}
          >
            {error}
          </div>
        )}

        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy
            ? "Please wait…"
            : mode === "signin"
              ? "Sign in"
              : "Create account"}
        </button>
      </form>

      <div className="relative text-center">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-[var(--border)]" />
        </div>
        <span className="relative bg-[var(--bg-card)] px-3 text-xs text-[var(--text-tertiary)]">
          or
        </span>
      </div>

      <button
        type="button"
        className="btn btn-secondary w-full"
        onClick={onGoogle}
        disabled={busy}
      >
        <GoogleIcon />
        Continue with Google
      </button>

      {guestAllowed && (
        <button
          type="button"
          className="btn btn-ghost w-full text-[var(--text-secondary)]"
          onClick={() => {
            enterGuestMode();
            window.location.href = "/";
          }}
        >
          Continue offline (this browser only)
        </button>
      )}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.2C29.2 35.3 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.3 4.1-4.1 5.5l.1.1 6.3 5.2C39.2 37 44 32 44 24c0-1.3-.1-2.3-.4-3.5z"
      />
    </svg>
  );
}
