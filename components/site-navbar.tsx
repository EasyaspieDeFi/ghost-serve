import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

interface SiteNavbarProps {
  actions?: ReactNode;
}

export function SiteNavbar({ actions }: SiteNavbarProps) {
  return (
    <header className="panel sticky top-0 z-40 mb-6 rounded-2xl border-slate-200/90 bg-white px-4 py-2.5 sm:px-6 sm:py-3.5">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <Link href="/" className="inline-flex min-w-0 items-center gap-2 sm:gap-3.5">
          <span className="relative h-11 w-11 shrink-0 sm:h-14 sm:w-14">
            <Image
              src="/images/logo.png"
              alt="GhostServe logo"
              fill
              className="object-contain object-center"
              priority
            />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-2xl">GhostServe</span>
            <span className="hidden text-sm font-medium text-slate-500 sm:block">Legal Service Delivery Platform</span>
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">{actions}</div>
      </div>
    </header>
  );
}
