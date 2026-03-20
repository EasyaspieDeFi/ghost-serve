import { NextResponse } from "next/server";
import { getServiceByShortToken, registerClick } from "@/lib/memory-store";

function parseUserAgent(userAgent = "") {
  const lower = userAgent.toLowerCase();
  const device = /mobile|iphone|android/.test(lower) ? "Mobile" : "Desktop";
  let os = "Unknown";

  if (lower.includes("windows")) os = "Windows";
  if (lower.includes("mac os")) os = "macOS";
  if (lower.includes("iphone") || lower.includes("ios")) os = "iOS";
  if (lower.includes("android")) os = "Android";
  if (lower.includes("linux")) os = "Linux";

  return { device, os };
}

export async function GET(request: Request, { params }: { params: { token: string } }) {
  const record = getServiceByShortToken(params.token);

  if (!record) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const userAgent = request.headers.get("user-agent") || "";
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  const { device, os } = parseUserAgent(userAgent);

  registerClick(record.id, {
    ipAddress: ip,
    userAgent,
    device,
    os
  });

  return NextResponse.redirect(new URL(`/report/${record.id}`, request.url));
}
