import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getSessionFromRequest } from "@/lib/auth";
import { getService, setCheckoutSession } from "@/lib/memory-store";
import { isResendConfigured } from "@/lib/resend";
import { appBaseUrl, getStripeClient } from "@/lib/stripe";

export async function POST(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const payload = (await request.json()) as { serviceId?: string };
    const serviceId = payload?.serviceId;

    if (!serviceId) {
      return NextResponse.json({ error: "Missing serviceId." }, { status: 400 });
    }

    const service = getService(serviceId, session.email);
    if (!service) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }

    if (service.paymentStatus === "paid") {
      return NextResponse.json({ error: "Service is already paid." }, { status: 400 });
    }

    if (service.channels.includes("email") && !isResendConfigured()) {
      return NextResponse.json(
        { error: "Email delivery is temporarily unavailable. Please contact support." },
        { status: 500 }
      );
    }

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        { error: "Payment processing is temporarily unavailable. Please contact support." },
        { status: 500 }
      );
    }

    const lineItems = [
      service.pricing.emailCents > 0
        ? {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: service.pricing.emailCents,
              product_data: {
                name: "Email Service"
              }
            }
          }
        : null,
      service.pricing.smsCents > 0
        ? {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: service.pricing.smsCents,
              product_data: {
                name: "SMS Add-On"
              }
            }
          }
        : null,
      service.pricing.reportCents > 0
        ? {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: service.pricing.reportCents,
              product_data: {
                name: "Ironclad Report + Affidavit"
              }
            }
          }
        : null
    ].filter(Boolean) as Stripe.Checkout.SessionCreateParams.LineItem[];

    if (lineItems.length === 0) {
      return NextResponse.json({ error: "No billable items found for this service." }, { status: 400 });
    }

    const baseUrl = appBaseUrl();

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      success_url: `${baseUrl}/report/${service.id}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/report/${service.id}?checkout=cancel`,
      metadata: {
        serviceId: service.id
      },
      customer_email: service.attorneyEmail
    });

    if (!checkoutSession.url) {
      return NextResponse.json({ error: "Stripe did not return a checkout URL." }, { status: 500 });
    }

    setCheckoutSession(service.id, checkoutSession.id);

    return NextResponse.json({ url: checkoutSession.url, sessionId: checkoutSession.id });
  } catch {
    return NextResponse.json({ error: "Unable to create Stripe checkout session." }, { status: 500 });
  }
}
