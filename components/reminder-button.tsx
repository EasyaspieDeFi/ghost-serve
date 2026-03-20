"use client";

import { useState } from "react";

interface ReminderButtonProps {
  serviceId: string;
  disabled?: boolean;
}

export function ReminderButton({ serviceId, disabled }: ReminderButtonProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function sendReminder() {
    setStatus("loading");
    setMessage("");

    try {
      const response = await fetch(`/api/subpoenas/${serviceId}/reminder`, {
        method: "POST"
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error || "Unable to schedule reminder.");
      }

      setStatus("done");
      setMessage(payload?.message || "Reminder scheduled.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to schedule reminder.");
    }
  }

  return (
    <div>
      <button
        type="button"
        disabled={disabled || status === "loading"}
        onClick={sendReminder}
        className="secondary-button text-xs disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "loading" ? "Scheduling..." : "Schedule 3-Day Reminder"}
      </button>
      {message && <p className="mt-2 text-xs text-slate-600">{message}</p>}
    </div>
  );
}
