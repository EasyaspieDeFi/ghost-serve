import { NextResponse } from "next/server";
import { registerOpen } from "@/lib/memory-store";

const oneByOneGif = Buffer.from("R0lGODlhAQABAPAAAAAAAAAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==", "base64");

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

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const serviceId = searchParams.get("id");

  if (serviceId) {
    const userAgent = request.headers.get("user-agent") || "";
    const forwarded = request.headers.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || "unknown";
    const { device, os } = parseUserAgent(userAgent);

    registerOpen(serviceId, {
      ipAddress: ip,
      userAgent,
      device,
      os
    });
  }

  return new NextResponse(oneByOneGif, {
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "no-cache, no-store, must-revalidate"
    }
  });
}
