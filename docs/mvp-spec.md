# GhostServe MVP Product Spec

## Product Goal

Enable law firms to serve subpoenas/summons via electronic channels for lower cost than traditional process servers, starting with California workflows.

## Core User Flow

1. Lawyer logs in.
2. Lawyer starts a new subpoena from dashboard.
3. Lawyer uploads or pastes subpoena content.
4. Lawyer enters recipient email and/or phone.
5. System suggests professional subject line.
6. One-click send through email and optional SMS.
7. System stores full event logs:
   - sent timestamp
   - delivery status
   - open/click events
   - IP and inferred device info
   - optional geolocation
8. Report is generated in 5-10 minutes with affidavit draft and diligence slots.
9. Optional reminder SMS can be scheduled.

## Legal Safety Baseline

- Prominent disclaimer: supplemental proof only, court approval required.
- No deceptive sender identity.
- Tracking can be toggled on/off per send.
- Default retention target: 90 days or case close policy.

## Pricing (MVP)

- $5 email send
- +$3 SMS add-on
- +$10 report + affidavit pack

## Stack Direction

- Frontend: Next.js App Router + Tailwind
- Backend: Next.js API routes (early), migrate to Supabase/Postgres
- Auth: Clerk or Supabase Auth
- Email: SendGrid or Resend
- SMS: Twilio
- Geolocation: ipinfo.io or MaxMind
- PDF: react-pdf / @pdfme
- Payments: Stripe
