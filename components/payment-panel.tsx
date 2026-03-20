"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

interface PaymentPanelProps {
  serviceId: string;
  paymentStatus: "unpaid" | "pending" | "paid";
  totalLabel: string;
  checkoutState?: string;
  sessionId?: string;
}

export function PaymentPanel({
  serviceId,
  paymentStatus,
  totalLabel,
  checkoutState,
  sessionId
}: PaymentPanelProps) {
  const router = useRouter();
  const [actionState, setActionState] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);

  const shouldConfirm = useMemo(
    () => checkoutState === "success" && Boolean(sessionId) && paymentStatus !== "paid",
    [checkoutState, sessionId, paymentStatus]
  );

  useEffect(() => {
    if (!shouldConfirm || !sessionId) return;

    let isCancelled = false;
    setConfirming(true);
    setMessage("Confirming Stripe payment...");

    fetch("/api/payments/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId, sessionId })
    })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          if (payload?.paymentStatus === "paid") {
            if (!isCancelled) {
              setMessage(payload?.error || "Payment confirmed, but delivery dispatch needs attention.");
              router.replace(`/report/${serviceId}`);
              router.refresh();
            }
            return;
          }
          throw new Error(payload?.error || "Unable to confirm payment.");
        }
        if (!isCancelled) {
          setMessage("Payment confirmed.");
          router.replace(`/report/${serviceId}`);
          router.refresh();
        }
      })
      .catch((error) => {
        if (!isCancelled) {
          setMessage(error instanceof Error ? error.message : "Unable to confirm payment.");
        }
      })
      .finally(() => {
        if (!isCancelled) setConfirming(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [shouldConfirm, serviceId, sessionId, router]);

  async function startCheckout() {
    setActionState("loading");
    setMessage("");

    try {
      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId })
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error || "Unable to start Stripe checkout.");
      }

      if (!payload?.url) {
        throw new Error("Stripe checkout URL missing.");
      }

      window.location.assign(payload.url);
    } catch (error) {
      setActionState("error");
      setMessage(error instanceof Error ? error.message : "Unable to start Stripe checkout.");
    } finally {
      setActionState("idle");
    }
  }

  if (paymentStatus === "paid") {
    return (
      <div className="success-banner">
        <p className="text-sm font-semibold">Payment received: {totalLabel}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-300 bg-white px-4 py-3">
        <p className="text-sm font-semibold text-slate-900">Amount due: {totalLabel}</p>
        <p className="mt-1 text-xs text-slate-600">
          Secure payment is processed by Stripe. Email dispatch is sent through Resend after successful payment.
        </p>
      </div>

      <button
        type="button"
        onClick={startCheckout}
        disabled={actionState === "loading" || confirming}
        className="primary-button disabled:cursor-not-allowed disabled:opacity-60"
      >
        {actionState === "loading" ? "Starting Checkout..." : "Pay With Stripe"}
      </button>

      {checkoutState === "cancel" && (
        <p className="text-xs font-medium text-amber-700">
          Checkout was canceled. Your service record is saved and you can complete payment any time.
        </p>
      )}

      {message && <p className="text-xs font-medium text-slate-700">{message}</p>}
    </div>
  );
}
