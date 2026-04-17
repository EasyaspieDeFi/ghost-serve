# GhostServe MVP

GhostServe is a legal-tech app for low-cost subpoena/summons service by email and SMS, with court-ready activity logs and report packaging.

## What Is Included

- Next.js 14 + TypeScript + Tailwind foundation
- Branded landing page using the GhostServe copy and visual direction
- App routes:
  - `/dashboard` for service overview
  - `/subpoenas/new` for send flow form
  - `/report/[id]` for event timeline and report status
- API routes:
  - `POST /api/subpoenas` to create a service request
  - `GET /api/subpoenas` to list service requests
  - `POST /api/payments/checkout` to create Stripe Checkout sessions
  - `POST /api/payments/confirm` to confirm paid Stripe sessions and dispatch email via Resend
  - `GET /api/track/pixel?id=<serviceId>` tracking pixel endpoint
  - `GET /api/r/[token]` click-tracking redirect endpoint
- Session auth with signed HTTP-only cookies and owner-scoped access
- SQLite persistence for services, tracking events, and payment status
- Legal safety language in key UX surfaces

## Local Run

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Auth Setup

1. Copy `.env.example` to `.env.local`.
2. Set `AUTH_PASSWORD` to a strong shared workspace password.
3. Set `AUTH_SECRET` to a long random secret.
4. Optional: set `AUTH_ALLOWED_EMAILS` (comma-separated) to restrict access by email.
5. Sign in at `/login`.

## Stripe Setup

1. Add a valid Stripe secret key to `STRIPE_SECRET_KEY`.
2. Set `NEXT_PUBLIC_APP_URL` for your environment.
3. Create a service from `/subpoenas/new`, then pay from `/report/[id]`.

## Resend Setup

1. Add `RESEND_API_KEY` from your Resend account.
2. Add `RESEND_FROM_EMAIL` using a verified sender/domain in Resend.
3. Use the email channel in `/subpoenas/new`, then complete Stripe payment to trigger outbound email dispatch.

## Important MVP Notes

- Current storage is SQLite-backed (`/lib/memory-store.ts`) using `SQLITE_PATH` (default `data/ghostserve.db`).
- Email delivery uses Resend after Stripe payment confirmation.
- SMS send behavior is still stubbed (Twilio not wired yet).
- Geolocation and affidavit PDF generation are not yet implemented.
- Session auth is implemented; Stripe subscription billing plans are not yet implemented.

## Suggested Next Build Order

1. Add Twilio provider with webhook-based SMS delivery status updates.
2. Add geolocation enrichment (ipinfo.io or MaxMind) for open/click events.
3. Generate real proof packet PDF (logs + map + affidavit template).
4. Add Stripe subscriptions and firm-level billing portal.
5. Add automated tests for auth, payments, and report timelines.
