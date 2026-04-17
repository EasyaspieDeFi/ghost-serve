import Link from "next/link";
import { SiteNavbar } from "@/components/site-navbar";

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10 sm:px-8">
      <SiteNavbar
        actions={
          <>
            <Link href="/" className="nav-secondary-button">
              Home
            </Link>
            <Link href="/dashboard" className="nav-secondary-button">
              Dashboard
            </Link>
          </>
        }
      />

      <section className="panel mt-8 rounded-2xl p-7 sm:p-8">
        <h1 className="text-3xl">Privacy Policy</h1>
        <p className="muted mt-3 text-base">
          GhostServe stores service activity records to help legal teams document delivery attempts and reporting
          timelines.
        </p>

        <div className="mt-6 space-y-4 text-sm text-slate-700">
          <p>
            We collect information you provide in service records, including contact details, case identifiers,
            delivery channels, and event timelines.
          </p>
          <p>
            When tracking is enabled, we log technical delivery metadata such as timestamps, IP addresses, device
            type, and user agent data.
          </p>
          <p>
            Payment processing is handled by Stripe. Email delivery is handled by Resend. GhostServe does not store
            full payment card details.
          </p>
          <p>
            Data is used to operate the service, generate reports, and support compliance workflows. If you need a
            data request, contact <a href="mailto:hello@ghostserve.com">hello@ghostserve.com</a>.
          </p>
        </div>
      </section>
    </main>
  );
}
