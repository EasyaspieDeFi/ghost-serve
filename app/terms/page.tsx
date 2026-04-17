import Link from "next/link";
import { SiteNavbar } from "@/components/site-navbar";

export default function TermsPage() {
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
        <h1 className="text-3xl">Terms of Use</h1>
        <p className="muted mt-3 text-base">
          GhostServe provides tools for documenting electronic service attempts and related delivery activity.
        </p>

        <div className="mt-6 space-y-4 text-sm text-slate-700">
          <p>
            You are responsible for confirming legal requirements in your jurisdiction, including court approval and
            service rules that apply to your matter.
          </p>
          <p>
            GhostServe provides supplemental documentation and does not replace legal advice, court orders, or formal
            service requirements.
          </p>
          <p>
            You agree to use the platform lawfully and only with authorized case data and recipient information.
          </p>
          <p>
            For account and legal questions, contact <a href="mailto:hello@ghostserve.com">hello@ghostserve.com</a>.
          </p>
        </div>
      </section>
    </main>
  );
}
