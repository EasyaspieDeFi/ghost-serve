import { NextResponse } from "next/server";
import { createService, listServices } from "@/lib/memory-store";
import { createServiceSchema } from "@/lib/validation";

export async function GET() {
  return NextResponse.json({ services: listServices() });
}

export async function POST(request: Request) {
  try {
    const input = await request.json();
    const result = createServiceSchema.safeParse(input);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: result.error.flatten() },
        { status: 400 }
      );
    }

    const service = createService(result.data);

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
