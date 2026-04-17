"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setMessage("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || "Unable to sign in.");
      }

      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to sign in.");
    } finally {
      setStatus("idle");
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel mt-6 space-y-5 rounded-2xl p-6 sm:p-7">
      <label>
        <span className="field-label">Work Email</span>
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="field-input"
          type="email"
          required
          autoComplete="email"
        />
      </label>

      <label>
        <span className="field-label">Password</span>
        <input
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="field-input"
          type="password"
          required
          autoComplete="current-password"
        />
      </label>

      <button type="submit" disabled={status === "loading"} className="primary-button disabled:opacity-60">
        {status === "loading" ? "Signing In..." : "Sign In"}
      </button>

      {message && <p className="warning-badge rounded-xl px-4 py-3 text-sm">{message}</p>}
    </form>
  );
}
