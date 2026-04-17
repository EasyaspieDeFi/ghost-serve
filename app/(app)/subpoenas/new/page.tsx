"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteNavbar } from "@/components/site-navbar";
import { buildPricing, formatUsd } from "@/lib/pricing";
import { buildSubjectLine } from "@/lib/subject";

interface FormState {
  attorneyEmail: string;
  caseName: string;
  recipientName: string;
  recipientEmail: string;
  recipientPhone: string;
  subpoenaText: string;
  subjectLine: string;
  emailEnabled: boolean;
  smsEnabled: boolean;
  trackingEnabled: boolean;
  ironcladReport: boolean;
}

const defaultState: FormState = {
  attorneyEmail: "",
  caseName: "",
  recipientName: "",
  recipientEmail: "",
  recipientPhone: "",
  subpoenaText: "",
  subjectLine: "",
  emailEnabled: true,
  smsEnabled: false,
  trackingEnabled: true,
  ironcladReport: true
};

export default function NewSubpoenaPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(defaultState);
  const [error, setError] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const suggestedSubject = useMemo(() => buildSubjectLine(form.recipientName), [form.recipientName]);

  const channels = useMemo(
    () => [form.emailEnabled ? "email" : null, form.smsEnabled ? "sms" : null].filter(Boolean) as Array<"email" | "sms">,
    [form.emailEnabled, form.smsEnabled]
  );

  const pricing = useMemo(() => buildPricing(channels, form.ironcladReport), [channels, form.ironcladReport]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (channels.length === 0) {
      setError("Select at least one delivery channel (email or SMS).");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/subpoenas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attorneyEmail: form.attorneyEmail,
          caseName: form.caseName,
          recipientName: form.recipientName,
          recipientEmail: form.recipientEmail || undefined,
          recipientPhone: form.recipientPhone || undefined,
          channels,
          subpoenaText: form.subpoenaText || undefined,
          trackingEnabled: form.trackingEnabled,
          ironcladReport: form.ironcladReport,
          subjectLine: form.subjectLine || suggestedSubject
        })
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || "Unable to create subpoena service.");
      }

      router.push(`/report/${payload.service.id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to create subpoena service.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8">
      <SiteNavbar
        actions={
          <>
            <Link href="/" className="nav-secondary-button">
              Home
            </Link>
            <Link href="/dashboard" className="nav-secondary-button">
              Dashboard
            </Link>
            <form action="/api/auth/logout" method="post">
              <button type="submit" className="nav-secondary-button">
                Log Out
              </button>
            </form>
          </>
        }
      />

      <h1 className="text-4xl">Create Electronic Service Notice</h1>
      <p className="muted mt-2 max-w-3xl text-base">
        Enter matter details, choose delivery channels, and continue to secure checkout to send and track delivery.
      </p>

      <form onSubmit={onSubmit} className="panel mt-6 space-y-6 rounded-2xl p-6 sm:p-7">
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="field-label">Attorney Email</span>
            <input
              value={form.attorneyEmail}
              onChange={(event) => setForm((old) => ({ ...old, attorneyEmail: event.target.value }))}
              className="field-input"
              type="email"
              required
            />
          </label>
          <label>
            <span className="field-label">Case Name</span>
            <input
              value={form.caseName}
              onChange={(event) => setForm((old) => ({ ...old, caseName: event.target.value }))}
              className="field-input"
              required
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="field-label">Recipient Name</span>
            <input
              value={form.recipientName}
              onChange={(event) => setForm((old) => ({ ...old, recipientName: event.target.value }))}
              className="field-input"
              required
            />
          </label>
          <label>
            <span className="field-label">Subject Line</span>
            <input
              value={form.subjectLine}
              placeholder={suggestedSubject}
              onChange={(event) => setForm((old) => ({ ...old, subjectLine: event.target.value }))}
              className="field-input"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="field-label">Recipient Email</span>
            <input
              value={form.recipientEmail}
              onChange={(event) => setForm((old) => ({ ...old, recipientEmail: event.target.value }))}
              className="field-input"
              type="email"
              placeholder="Required when email channel is enabled"
            />
          </label>
          <label>
            <span className="field-label">Recipient Phone</span>
            <input
              value={form.recipientPhone}
              onChange={(event) => setForm((old) => ({ ...old, recipientPhone: event.target.value }))}
              className="field-input"
              placeholder="Required when SMS channel is enabled"
            />
          </label>
        </div>

        <label>
          <span className="field-label">Subpoena Text</span>
          <textarea
            value={form.subpoenaText}
            onChange={(event) => setForm((old) => ({ ...old, subpoenaText: event.target.value }))}
            className="field-input min-h-36"
            placeholder="Paste subpoena or summons text. File upload can be added next."
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="choice-tile">
            <input
              type="checkbox"
              checked={form.emailEnabled}
              onChange={(event) => setForm((old) => ({ ...old, emailEnabled: event.target.checked }))}
            />
            <span className="text-sm font-semibold text-slate-800">Email Service ($5)</span>
          </label>
          <label className="choice-tile">
            <input
              type="checkbox"
              checked={form.smsEnabled}
              onChange={(event) => setForm((old) => ({ ...old, smsEnabled: event.target.checked }))}
            />
            <span className="text-sm font-semibold text-slate-800">SMS Add-On (+$3)</span>
          </label>
          <label className="choice-tile">
            <input
              type="checkbox"
              checked={form.ironcladReport}
              onChange={(event) => setForm((old) => ({ ...old, ironcladReport: event.target.checked }))}
            />
            <span className="text-sm font-semibold text-slate-800">Ironclad Report (+$10)</span>
          </label>
          <label className="choice-tile">
            <input
              type="checkbox"
              checked={form.trackingEnabled}
              onChange={(event) => setForm((old) => ({ ...old, trackingEnabled: event.target.checked }))}
            />
            <span className="text-sm font-semibold text-slate-800">Tracking Enabled</span>
          </label>
        </div>

        <div className="panel rounded-xl border-slate-300 bg-slate-50 px-4 py-3">
          <p className="text-sm font-semibold text-slate-900">Estimated total due: {formatUsd(pricing.totalCents)}</p>
          <p className="mt-1 text-xs text-slate-600">
            Payment is collected securely via Stripe after this service record is created.
          </p>
        </div>

        <div className="warning-badge rounded-xl px-4 py-3 text-sm">
          Legal safety: this is supplemental delivery evidence only. Confirm court approval for electronic service in
          your jurisdiction.
        </div>

        {error && <p className="warning-badge rounded-xl px-4 py-3 text-sm">{error}</p>}

        <div className="flex flex-wrap gap-3">
          <button disabled={isSubmitting} className="primary-button disabled:cursor-not-allowed disabled:opacity-60">
            {isSubmitting ? "Saving Matter..." : "Continue to Secure Checkout"}
          </button>
          <button type="button" onClick={() => router.push("/dashboard")} className="secondary-button">
            Cancel
          </button>
        </div>
      </form>
    </main>
  );
}
