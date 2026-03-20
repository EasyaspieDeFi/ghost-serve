import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getService, setCheckoutSession } from "@/lib/memory-store";
import { isResendConfigured } from "@/lib/resend";
import { appBaseUrl, getStripeClient } from "@/lib/stripe";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as { serviceId?: string };
    const serviceId = payload?.serviceId;

    if (!serviceId) {
      return NextResponse.json({ error: "Missing serviceId." }, { status: 400 });
    }

    const service = getService(serviceId);
    if (!service) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }

    if (service.paymentStatus === "paid") {
      return NextResponse.json({ error: "Service is already paid." }, { status: 400 });
    }

    if (service.channels.includes("email") && !isResendConfigured()) {
      return NextResponse.json(
        { error: "Resend is not configured. Add RESEND_API_KEY and RESEND_FROM_EMAIL before checkout." },
        { status: 500 }
      );
    }

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        { error: "Stripe is not configured. Add STRIPE_SECRET_KEY in environment variables." },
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

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      success_url: `${baseUrl}/report/${service.id}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/report/${service.id}?checkout=cancel`,
      metadata: {
        serviceId: service.id
      },
      customer_email: service.attorneyEmail
    });

    if (!session.url) {
      return NextResponse.json({ error: "Stripe did not return a checkout URL." }, { status: 500 });
    }

    setCheckoutSession(service.id, session.id);

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch {
    return NextResponse.json({ error: "Unable to create Stripe checkout session." }, { status: 500 });
  }
}
