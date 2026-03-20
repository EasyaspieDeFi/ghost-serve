# GhostServe MVP Scaffold

GhostServe is a legal-tech app for low-cost subpoena/summons service by email and SMS, with court-ready activity logs and report packaging.

## What Is Included

- Next.js 14 + TypeScript + Tailwind foundation
- Branded landing page using the GhostServe copy and visual direction
- App routes:
  - `/dashboard` for service overview
  - `/subpoenas/new` for send flow form
  - `/report/[id]` for event timeline and report status
- API stubs:
  - `POST /api/subpoenas` to create a service request
  - `GET /api/subpoenas` to list service requests
  - `POST /api/payments/checkout` to create Stripe Checkout sessions
  - `POST /api/payments/confirm` to confirm paid Stripe sessions and dispatch email via Resend
  - `GET /api/track/pixel?id=<serviceId>` tracking pixel endpoint
  - `GET /api/r/[token]` click-tracking redirect endpoint
- Legal safety language in key UX surfaces

## Local Run

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Stripe Setup

1. Copy `.env.example` to `.env.local`.
2. Add a valid Stripe secret key to `STRIPE_SECRET_KEY`.
3. Set `NEXT_PUBLIC_APP_URL` for your environment.
4. Create a service from `/subpoenas/new`, then pay from `/report/[id]`.

## Resend Setup

1. Add `RESEND_API_KEY` from your Resend account.
2. Add `RESEND_FROM_EMAIL` using a verified sender/domain in Resend.
3. Use the email channel in `/subpoenas/new`, then complete Stripe payment to trigger outbound email dispatch.

## Important MVP Notes

- Current storage is in-memory (`/lib/memory-store.ts`) for rapid prototyping.
- Email delivery uses Resend after Stripe payment confirmation.
- SMS send behavior is still stubbed (Twilio not wired yet).
- Geolocation and affidavit PDF generation are not yet implemented.
- Authentication and billing are not yet implemented.

## Suggested Next Build Order

1. Add Supabase Postgres persistence with a 90-day retention job.
2. Wire auth (Clerk or Supabase Auth) and attorney-level RBAC.
3. Add Twilio provider with webhook-based SMS delivery status updates.
4. Generate real proof packet PDF (logs + map + affidavit template).
5. Add Stripe one-time pricing and subscription plans.
