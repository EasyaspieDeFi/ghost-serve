import Link from "next/link";
import { notFound } from "next/navigation";
import { PaymentPanel } from "@/components/payment-panel";
import { ReminderButton } from "@/components/reminder-button";
import { SiteNavbar } from "@/components/site-navbar";
import { getService } from "@/lib/memory-store";
import { formatUsd } from "@/lib/pricing";
import { requireSession } from "@/lib/auth";

function deliveryStatusClass(status: string) {
  if (status === "opened") return "status-pill status-opened";
  if (status === "clicked") return "status-pill status-clicked";
  if (status === "sent" || status === "delivered") return "status-pill status-sent";
  return "status-pill";
}

function paymentStatusClass(status: string) {
  if (status === "paid") return "status-pill status-paid";
  if (status === "pending") return "status-pill status-pending";
  return "status-pill status-unpaid";
}

function formatEventTypeLabel(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatStatusLabel(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatChannelLabel(value: string) {
  return value === "sms" ? "SMS" : "Email";
}

export default function ReportPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams?: { checkout?: string | string[]; session_id?: string | string[] };
}) {
  const session = requireSession();
  const service = getService(params.id, session.email);

  if (!service) {
    notFound();
  }

  const reportReady = new Date(service.reportReadyAt).getTime() <= Date.now();
  const checkoutState = typeof searchParams?.checkout === "string" ? searchParams.checkout : undefined;
  const sessionId = typeof searchParams?.session_id === "string" ? searchParams.session_id : undefined;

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

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Proof Summary</p>
          <h1 className="mt-2 text-3xl">{service.caseName}</h1>
          <p className="muted mt-2 text-base">
            Recipient: {service.recipientName} {service.recipientEmail ? `(${service.recipientEmail})` : ""}
          </p>
        </div>
      </div>

      <section className="panel mt-6 rounded-2xl p-6">
        <div className="flex flex-wrap gap-2">
          <span className={deliveryStatusClass(service.status)}>{formatStatusLabel(service.status)}</span>
          <span className={paymentStatusClass(service.paymentStatus)}>{formatStatusLabel(service.paymentStatus)}</span>
          <span className="status-pill">{service.channels.map(formatChannelLabel).join(" + ")}</span>
          <span className="status-pill">{service.trackingEnabled ? "Tracking Enabled" : "Tracking Disabled"}</span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-slate-900">Subject Line</p>
            <p className="muted mt-1 text-sm">{service.subjectLine}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Billing Summary</p>
            <p className="muted mt-1 text-sm">Email: {formatUsd(service.pricing.emailCents)}</p>
            <p className="muted text-sm">SMS: {formatUsd(service.pricing.smsCents)}</p>
            <p className="muted text-sm">Report: {formatUsd(service.pricing.reportCents)}</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">Total: {formatUsd(service.pricing.totalCents)}</p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          Expected Report Time:{" "}
          {new Date(service.reportReadyAt).toLocaleString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit"
          })}
        </div>

        <div className="mt-5">
          <PaymentPanel
            serviceId={service.id}
            paymentStatus={service.paymentStatus}
            totalLabel={formatUsd(service.pricing.totalCents)}
            checkoutState={checkoutState}
            sessionId={sessionId}
          />
        </div>

        <div className="mt-5">
          <ReminderButton serviceId={service.id} disabled={!service.channels.includes("sms")} />
        </div>

        {service.trackingEnabled && (
          <div className="mt-5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-3 text-xs text-slate-600">
            Tracking is active. Email opens and link clicks are logged automatically for this service.
          </div>
        )}

        <div className="mt-4 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
          {reportReady
            ? "Your report is ready for download."
            : "Your report is processing. Logs and affidavit draft are typically assembled in 5-10 minutes."}
        </div>
      </section>

      <section className="panel mt-5 rounded-2xl p-6">
        <h2 className="text-2xl">Activity Timeline</h2>
        <ul className="mt-4 space-y-3">
          {service.events.map((eventItem) => (
            <li key={eventItem.id} className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold uppercase tracking-wide text-slate-700">
                  {formatEventTypeLabel(eventItem.type)}
                </span>
                <span className="text-xs text-slate-500">
                  {new Date(eventItem.timestamp).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    second: "2-digit"
                  })}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                IP: {eventItem.ipAddress || "N/A"} | City: {eventItem.city || "N/A"} | ZIP: {eventItem.postalCode || "N/A"}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Device: {eventItem.device || "N/A"} | OS: {eventItem.os || "N/A"} | Agent: {eventItem.userAgent || "N/A"}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
