import type { DeliveryChannel } from "@/lib/types";

export const PRICE_EMAIL_CENTS = 500;
export const PRICE_SMS_CENTS = 300;
export const PRICE_REPORT_CENTS = 1000;

export interface PricingBreakdown {
  emailCents: number;
  smsCents: number;
  reportCents: number;
  totalCents: number;
  currency: "usd";
}

export function buildPricing(channels: DeliveryChannel[], ironcladReport: boolean): PricingBreakdown {
  const emailCents = channels.includes("email") ? PRICE_EMAIL_CENTS : 0;
  const smsCents = channels.includes("sms") ? PRICE_SMS_CENTS : 0;
  const reportCents = ironcladReport ? PRICE_REPORT_CENTS : 0;

  return {
    emailCents,
    smsCents,
    reportCents,
    totalCents: emailCents + smsCents + reportCents,
    currency: "usd"
  };
}

export function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(cents / 100);
}
