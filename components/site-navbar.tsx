import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

interface SiteNavbarProps {
  actions?: ReactNode;
}

export function SiteNavbar({ actions }: SiteNavbarProps) {
  return (
    <header className="panel sticky top-0 z-40 mb-6 rounded-2xl border-slate-200/90 bg-white px-4 py-3.5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="inline-flex items-center gap-3.5">
          <span className="relative h-20 w-20 shrink-0">
            <Image
              src="/images/logo.png"
              alt="GhostServe logo"
              fill
              className="object-contain object-center"
              priority
            />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-2xl font-bold tracking-tight text-slate-900">GhostServe</span>
            <span className="text-sm font-medium text-slate-500">Legal Service Delivery Platform</span>
          </span>
        </Link>

        <div className="flex items-center gap-2">{actions}</div>
      </div>
    </header>
  );
}
