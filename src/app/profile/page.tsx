"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function ProfilePage() {
  const { user, displayName, updateDisplayName, guestMode, configured } =
    useAuth();
  const [name, setName] = useState(displayName);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(displayName);
  }, [displayName]);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSaving(true);
    try {
      await updateDisplayName(name);
      setMessage("Name updated. It will appear on PNG reports.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update name");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 fade-in max-w-lg">
      <header>
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text)] mb-3"
        >
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--bg-inset)]">
            <UserRound className="h-5 w-5 text-[var(--text-secondary)]" />
          </span>
          <div>
            <h1 className="page-title !text-2xl">Profile</h1>
            <p className="page-subtitle !mt-0.5">
              Your name appears on daily PNG reports
            </p>
          </div>
        </div>
      </header>

      <form onSubmit={onSave} className="card p-6 space-y-5">
        <div>
          <label className="label">Display name</label>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            maxLength={80}
            required
          />
          <p className="text-xs text-[var(--text-tertiary)] mt-2">
            Shown at the top of downloadable daily reports.
          </p>
        </div>

        {user?.email && (
          <div>
            <p className="label">Email</p>
            <p className="text-sm text-[var(--text-secondary)]">{user.email}</p>
          </div>
        )}

        {guestMode && (
          <p className="text-xs text-[var(--text-tertiary)] leading-relaxed">
            Guest mode — name is saved in this browser only.
            {configured ? " Sign in to sync name with your account." : ""}
          </p>
        )}

        {error && (
          <div
            className="rounded-xl px-4 py-3 text-sm"
            style={{ background: "var(--loss-soft)", color: "var(--loss)" }}
          >
            {error}
          </div>
        )}
        {message && (
          <div
            className="rounded-xl px-4 py-3 text-sm"
            style={{ background: "var(--profit-soft)", color: "var(--profit)" }}
          >
            {message}
          </div>
        )}

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving…" : "Save name"}
        </button>
      </form>
    </div>
  );
}
