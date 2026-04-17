import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { getService, markServiceDispatched, markServicePaid } from "@/lib/memory-store";
import { sendServiceEmail } from "@/lib/resend";
import { getStripeClient } from "@/lib/stripe";

export async function POST(request: Request) {
  const sessionOwner = getSessionFromRequest(request);
  if (!sessionOwner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const payload = (await request.json()) as { serviceId?: string; sessionId?: string };
    const serviceId = payload?.serviceId;
    const sessionId = payload?.sessionId;

    if (!serviceId || !sessionId) {
      return NextResponse.json({ error: "Missing serviceId or sessionId." }, { status: 400 });
    }

    const service = getService(serviceId, sessionOwner.email);
    if (!service) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }

    const alreadyDispatched = service.events.some(
      (item) => item.type === "sent" || item.type === "delivered"
    );

    if (service.paymentStatus === "paid" && alreadyDispatched) {
      return NextResponse.json({ ok: true, paymentStatus: "paid" });
    }

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        { error: "Payment processing is temporarily unavailable. Please contact support." },
        { status: 500 }
      );
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.metadata?.serviceId !== service.id) {
      return NextResponse.json({ error: "Checkout session does not match this service." }, { status: 400 });
    }

    if (session.payment_status !== "paid") {
      return NextResponse.json(
        { error: "Payment has not completed yet.", paymentStatus: session.payment_status },
        { status: 400 }
      );
    }

    markServicePaid(service.id, session.id);
    let emailDispatchId: string | undefined;

    if (service.channels.includes("email") && service.recipientEmail) {
      const sendResult = await sendServiceEmail(service);
      if (!sendResult.ok) {
        return NextResponse.json(
          {
            error: "Payment confirmed, but delivery could not be completed. Please contact support.",
            paymentStatus: "paid"
          },
          { status: 502 }
        );
      }
      emailDispatchId = sendResult.id;
    }

    markServiceDispatched(service.id);

    return NextResponse.json({ ok: true, paymentStatus: "paid", emailDispatchId });
  } catch {
    return NextResponse.json({ error: "Unable to confirm Stripe payment." }, { status: 500 });
  }
}
