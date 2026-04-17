import Link from "next/link";
import { SiteNavbar } from "@/components/site-navbar";
import { getOptionalSession } from "@/lib/auth";

const trustBadges = [
  "Built for California litigators",
  "AB 1775 ready workflows",
  "256-bit encrypted",
  "Attorney-first support"
];

const features = [
  {
    title: "Serve Once, Document Thoroughly",
    body: "Upload a subpoena, send by email and SMS, and preserve every timestamp in a single record."
  },
  {
    title: "Professional Delivery Evidence",
    body: "Track sent, delivered, opened, and clicked events with IP and device metadata for court context."
  },
  {
    title: "Court-Ready Report Package",
    body: "Generate a polished proof report and affidavit draft that your team can review before filing."
  }
];

export default function HomePage() {
  const session = getOptionalSession();

  return (
    <main className="mx-auto w-full max-w-6xl px-6 pb-16 pt-8 sm:px-8 lg:px-12">
      <SiteNavbar
        actions={
          session ? (
            <Link href="/dashboard" className="nav-secondary-button">
              Dashboard
            </Link>
          ) : (
            <Link href="/login" className="nav-secondary-button">
              Sign In
            </Link>
          )
        }
      />

      <section className="panel mt-8 rounded-2xl p-7 sm:p-10">
        <p className="badge inline-flex">Trusted Electronic Service</p>
        <h1 className="mt-4 max-w-4xl text-4xl leading-tight sm:text-5xl">
          Reduce process-server costs with secure email and SMS service for civil matters.
        </h1>
        <p className="muted mt-4 max-w-3xl text-lg">
          GhostServe helps firms document electronic service attempts with clear timelines and professional reporting in
          minutes.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/subpoenas/new" className="primary-button">
            Start Free - 1 Serve Included
          </Link>
          <Link href="/dashboard" className="secondary-button">
            Review Active Matters
          </Link>
        </div>
        <p className="mt-4 text-sm text-slate-600">
          Disclaimer: This platform provides supplemental proof only. Court approval remains required for electronic
          service.
        </p>
      </section>

      <section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {trustBadges.map((item) => (
          <div key={item} className="panel rounded-xl px-4 py-3 text-sm font-semibold text-slate-700">
            {item}
          </div>
        ))}
      </section>

      <section className="mt-10">
        <h2 className="text-3xl">Why Firms Choose GhostServe</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {features.map((feature) => (
            <article key={feature.title} className="panel rounded-2xl p-5">
              <h3 className="text-xl">{feature.title}</h3>
              <p className="muted mt-3 text-base">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-3">
        <article className="panel rounded-2xl p-6">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Free Trial</p>
          <h3 className="mt-2 text-2xl">First serve at no cost</h3>
          <p className="muted mt-2">Credit card required to begin.</p>
        </article>
        <article className="panel rounded-2xl p-6">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Pay As You Go</p>
          <h3 className="mt-2 text-2xl">$5 email + $3 SMS + $10 report</h3>
          <p className="muted mt-2">Only pay for what each matter needs.</p>
        </article>
        <article className="panel rounded-2xl border-slate-400 p-6">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Pro Plan</p>
          <h3 className="mt-2 text-2xl">$19 per month</h3>
          <p className="muted mt-2">Unlimited sends, reports, and priority support.</p>
        </article>
      </section>

      <section className="panel mt-10 rounded-2xl bg-slate-900 p-8 text-center text-white">
        <h2 className="text-3xl text-white sm:text-4xl">Stop paying process servers to chase dodgers.</h2>
        <p className="mx-auto mt-3 max-w-2xl text-base text-slate-200 sm:text-lg">
          Join California firms using GhostServe to lower costs and move cases faster.
        </p>
        <Link href="/subpoenas/new" className="secondary-button mt-6 border-white bg-white text-slate-900">
          Start Serving - Free Trial
        </Link>
      </section>

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-300 py-6 text-sm text-slate-600">
        <span>© 2026 GhostServe</span>
        <div className="flex gap-4">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <a href="mailto:hello@ghostserve.com">hello@ghostserve.com</a>
        </div>
      </footer>
    </main>
  );
}
