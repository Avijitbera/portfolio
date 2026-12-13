"use client";

import { CheckCircle, LockKey, SignIn } from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";
import { setOwnerTabId } from "@/lib/owner-session-client";

interface OwnerLoginCardProps {
  reason?: string;
  alreadyAuthenticated: boolean;
  authenticatedEmail?: string;
  onAuthenticated: (email: string, tabId: string) => void;
}

export function OwnerLoginCard({
  reason,
  alreadyAuthenticated,
  authenticatedEmail,
  onAuthenticated,
}: OwnerLoginCardProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successEmail, setSuccessEmail] = useState<string | null>(null);

  if (alreadyAuthenticated || successEmail) {
    return (
      <div className="mt-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 font-mono text-xs">
        <div className="flex items-center gap-2 text-emerald-400">
          <CheckCircle className="size-4 shrink-0" weight="duotone" />
          <span className="font-semibold">Super User Mode active</span>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Signed in as{" "}
          <span className="text-foreground">
            {successEmail ?? authenticatedEmail ?? "owner"}
          </span>{" "}
          for this browser tab. You can now import GitHub repos, edit projects,
          or update skills.
        </p>
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const payload = (await response.json()) as {
        authenticated?: boolean;
        email?: string;
        tabId?: string;
        error?: string;
      };

      if (!response.ok || !payload.authenticated || !payload.tabId) {
        setError(payload.error ?? "Invalid email or password.");
        return;
      }

      setOwnerTabId(payload.tabId);
      setPassword("");
      setSuccessEmail(payload.email ?? email);
      onAuthenticated(payload.email ?? email, payload.tabId);
    } catch {
      setError("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-2 space-y-3 rounded-xl border border-border bg-background/80 p-3.5"
    >
      <div className="flex items-center gap-2 font-mono text-xs font-semibold text-foreground">
        <LockKey className="size-4 text-signal" weight="duotone" />
        <span>Super User Login</span>
      </div>

      {reason && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {reason}
        </p>
      )}

      <div className="space-y-2">
        <label className="block">
          <span className="sr-only">Owner Email</span>
          <input
            type="email"
            required
            autoComplete="username"
            placeholder="Owner email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-9 w-full rounded-lg border border-border bg-card px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>

        <label className="block">
          <span className="sr-only">Password</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-9 w-full rounded-lg border border-border bg-card px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
      </div>

      {error && (
        <p className="font-mono text-[11px] text-destructive">{error}</p>
      )}

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <span className="font-mono text-[10px] text-muted-foreground">
          Tab-scoped · resets on close
        </span>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-foreground px-3 font-mono text-xs font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <SignIn className="size-3.5" weight="bold" />
          <span>{submitting ? "Verifying..." : "Unlock"}</span>
        </button>
      </div>
    </form>
  );
}
