import { NextResponse } from "next/server";
import { createService, listServices } from "@/lib/memory-store";
import { getSessionFromRequest } from "@/lib/auth";
import { createServiceSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({ services: listServices(session.email) });
}

export async function POST(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const input = await request.json();
    const result = createServiceSchema.safeParse(input);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: result.error.flatten() },
        { status: 400 }
      );
    }

    const service = createService(result.data, session.email);

    return NextResponse.json(
      {
        service,
        message: "Service created. Complete Stripe payment to dispatch delivery.",
        reportEtaMinutes: 8
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Unable to create service request." }, { status: 500 });
  }
}
