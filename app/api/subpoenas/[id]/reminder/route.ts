import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { getService, registerReminder } from "@/lib/memory-store";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const service = getService(params.id, session.email);

  if (!service) {
    return NextResponse.json({ error: "Service record not found." }, { status: 404 });
  }

  if (!service.channels.includes("sms")) {
    return NextResponse.json({ error: "Reminder is only available for SMS-enabled sends." }, { status: 400 });
  }

  registerReminder(service.id);

  return NextResponse.json({ ok: true, message: "Reminder queued for +3 day follow-up window." });
}
