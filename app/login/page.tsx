import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { SiteNavbar } from "@/components/site-navbar";
import { getOptionalSession } from "@/lib/auth";

export default function LoginPage() {
  const session = getOptionalSession();
  if (session) {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8">
      <SiteNavbar
        actions={
          <Link href="/" className="nav-secondary-button">
            Home
          </Link>
        }
      />

      <h1 className="text-4xl">Sign In</h1>
      <p className="muted mt-2 max-w-2xl text-base">
        Access your GhostServe matters, payment status, and delivery reports.
      </p>

      <LoginForm />
    </main>
  );
}
