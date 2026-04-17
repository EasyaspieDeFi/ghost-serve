import Link from "next/link";
import { listServices } from "@/lib/memory-store";
import { formatUsd } from "@/lib/pricing";
import { SiteNavbar } from "@/components/site-navbar";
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

function formatLabel(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function DashboardPage() {
  const session = requireSession();
  const records = listServices(session.email);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 lg:px-12">
      <SiteNavbar
        actions={
          <>
            <Link href="/" className="nav-secondary-button">
              Home
            </Link>
            <Link href="/subpoenas/new" className="nav-primary-button">
              New Subpoena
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
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Firm Dashboard</p>
          <h1 className="mt-2 text-4xl">Case Delivery Overview</h1>
          <p className="muted mt-2 max-w-2xl text-base">
            Review delivery progress, payment status, and report readiness across your active matters.
          </p>
        </div>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-4">
        <article className="panel rounded-2xl p-5">
          <p className="text-sm text-slate-600">Total Matters</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{records.length}</p>
        </article>
        <article className="panel rounded-2xl p-5">
          <p className="text-sm text-slate-600">Opened or Clicked</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {records.filter((item) => item.status === "opened" || item.status === "clicked").length}
          </p>
        </article>
        <article className="panel rounded-2xl p-5">
          <p className="text-sm text-slate-600">Paid Matters</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {records.filter((item) => item.paymentStatus === "paid").length}
          </p>
        </article>
        <article className="panel rounded-2xl p-5">
          <p className="text-sm text-slate-600">Reports Pending</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {
              records.filter((item) => {
                const reportAt = new Date(item.reportReadyAt).getTime();
                return reportAt > Date.now();
              }).length
            }
          </p>
        </article>
      </section>

      <section className="panel mt-6 overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-5 py-3 font-semibold">Case</th>
                <th className="px-5 py-3 font-semibold">Recipient</th>
                <th className="px-5 py-3 font-semibold">Channels</th>
                <th className="px-5 py-3 font-semibold">Delivery</th>
                <th className="px-5 py-3 font-semibold">Payment</th>
                <th className="px-5 py-3 font-semibold">Amount</th>
                <th className="px-5 py-3 font-semibold">Created</th>
                <th className="px-5 py-3 font-semibold">Report</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 && (
                <tr>
                  <td className="px-5 py-6 text-slate-600" colSpan={8}>
                    No matters yet. Create your first subpoena to begin tracking delivery activity.
                  </td>
                </tr>
              )}
              {records.map((record) => (
                <tr key={record.id} className="border-b border-slate-200 last:border-none">
                  <td className="px-5 py-4 font-semibold text-slate-900">{record.caseName}</td>
                  <td className="px-5 py-4 text-slate-700">
                    {record.recipientName}
                    <div className="text-xs text-slate-500">{record.recipientEmail || record.recipientPhone || "-"}</div>
                  </td>
                  <td className="px-5 py-4 uppercase text-slate-700">{record.channels.join(" + ")}</td>
                  <td className="px-5 py-4">
                    <span className={deliveryStatusClass(record.status)}>{formatLabel(record.status)}</span>
                  </td>
                  <td className="px-5 py-4">
                    <span className={paymentStatusClass(record.paymentStatus)}>{formatLabel(record.paymentStatus)}</span>
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{formatUsd(record.pricing.totalCents)}</td>
                  <td className="px-5 py-4 text-slate-600">
                    {new Date(record.createdAt).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit"
                    })}
                  </td>
                  <td className="px-5 py-4">
                    <Link href={`/report/${record.id}`} className="font-bold text-[#0f5f8f] hover:text-[#0a4d74]">
                      View Report
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
