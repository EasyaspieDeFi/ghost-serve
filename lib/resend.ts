import { appBaseUrl } from "@/lib/stripe";
import type { ServiceRecord } from "@/lib/types";

type ResendApiResponse = {
  id?: string;
  message?: string;
  error?: string;
};

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildTrackingPixelUrl(serviceId: string): string {
  return `${appBaseUrl()}/api/track/pixel?id=${encodeURIComponent(serviceId)}`;
}

function buildClickUrl(service: ServiceRecord): string | null {
  if (!service.trackingEnabled || !service.shortToken) return null;
  return `${appBaseUrl()}/api/r/${service.shortToken}`;
}

function buildHtml(service: ServiceRecord): string {
  const trackingPixelUrl = buildTrackingPixelUrl(service.id);
  const clickUrl = buildClickUrl(service);
  const subpoenaSnippet = (service.subpoenaText || "Please see attached legal notice details.")
    .slice(0, 1200)
    .trim();

  const actionBlock = clickUrl
    ? `<p style="margin:20px 0;">
         <a href="${clickUrl}" style="display:inline-block;padding:12px 18px;background:#0f4c81;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">
           View Legal Notice
         </a>
       </p>`
    : "";

  const pixelTag = service.trackingEnabled
    ? `<img src="${trackingPixelUrl}" alt="" width="1" height="1" style="display:block;border:0;outline:none;text-decoration:none;" />`
    : "";

  return `
    <div style="font-family:Arial,sans-serif;background:#f8fafc;color:#0f172a;padding:24px;">
      <div style="max-width:680px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
        <h1 style="font-size:20px;line-height:1.3;margin:0 0 12px;">${escapeHtml(service.subjectLine)}</h1>
        <p style="margin:0 0 10px;">This email is a legal service notice regarding case <strong>${escapeHtml(
          service.caseName
        )}</strong>.</p>
        <p style="margin:0 0 6px;"><strong>Recipient:</strong> ${escapeHtml(service.recipientName)}</p>
        <p style="margin:0 0 16px;"><strong>From attorney:</strong> ${escapeHtml(service.attorneyEmail)}</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;white-space:pre-wrap;line-height:1.5;">
          ${escapeHtml(subpoenaSnippet)}
        </div>
        ${actionBlock}
        <p style="font-size:12px;color:#475569;margin-top:20px;">
          GhostServe provides supplemental delivery proof and tracking artifacts for counsel review.
        </p>
      </div>
    </div>
    ${pixelTag}
  `.trim();
}

function buildText(service: ServiceRecord): string {
  const clickUrl = buildClickUrl(service);
  const lines = [
    service.subjectLine,
    "",
    `Case: ${service.caseName}`,
    `Recipient: ${service.recipientName}`,
    `From attorney: ${service.attorneyEmail}`,
    "",
    (service.subpoenaText || "Please see attached legal notice details.").slice(0, 1200).trim()
  ];

  if (clickUrl) {
    lines.push("", `View legal notice: ${clickUrl}`);
  }

  return lines.join("\n");
}

export async function sendServiceEmail(service: ServiceRecord): Promise<{ ok: true; id?: string } | { ok: false; error: string }> {
  if (!service.channels.includes("email") || !service.recipientEmail) {
    return { ok: true };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !fromEmail) {
    return { ok: false, error: "Resend is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL." };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [service.recipientEmail],
      reply_to: service.attorneyEmail,
      subject: service.subjectLine,
      html: buildHtml(service),
      text: buildText(service)
    })
  });

  const payload = (await response.json().catch(() => ({}))) as ResendApiResponse;
  if (!response.ok) {
    return {
      ok: false,
      error: payload.message || payload.error || "Resend request failed."
    };
  }

  return { ok: true, id: payload.id };
}
