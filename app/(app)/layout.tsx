import type { ReactNode } from "react";
import { requireSession } from "@/lib/auth";

export default function ProtectedAppLayout({ children }: { children: ReactNode }) {
  requireSession();
  return children;
}
