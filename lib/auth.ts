import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "ghostserve_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export type SessionData = {
  email: string;
  exp: number;
};

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function getAuthSecret(): string | null {
  const secret = process.env.AUTH_SECRET?.trim();
  return secret || null;
}

function encodeBase64Url(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function decodeBase64Url(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function safeCompareStrings(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");

  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function createSessionToken(email: string): string | null {
  const secret = getAuthSecret();
  if (!secret) return null;

  const payloadObject: SessionData = {
    email: normalizeEmail(email),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
  };

  const payload = encodeBase64Url(JSON.stringify(payloadObject));
  const signature = signPayload(payload, secret);
  return `${payload}.${signature}`;
}

function parseSessionToken(token: string): SessionData | null {
  const secret = getAuthSecret();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;
  const expectedSignature = signPayload(payload, secret);

  if (!safeCompareStrings(signature, expectedSignature)) {
    return null;
  }

  try {
    const parsed = JSON.parse(decodeBase64Url(payload)) as Partial<SessionData>;

    if (!parsed.email || typeof parsed.email !== "string") return null;
    if (!parsed.exp || typeof parsed.exp !== "number") return null;
    if (parsed.exp <= Math.floor(Date.now() / 1000)) return null;

    return {
      email: normalizeEmail(parsed.email),
      exp: parsed.exp
    };
  } catch {
    return null;
  }
}

function readCookieValue(cookieHeader: string, name: string): string | null {
  const pairs = cookieHeader.split(";");

  for (const pair of pairs) {
    const [key, ...valueParts] = pair.trim().split("=");
    if (key !== name) continue;
    const value = valueParts.join("=");
    return value || null;
  }

  return null;
}

function configuredAllowedEmails(): string[] {
  return (process.env.AUTH_ALLOWED_EMAILS || "")
    .split(",")
    .map((item) => normalizeEmail(item))
    .filter(Boolean);
}

export function validateCredentials(email: string, password: string):
  | { ok: true; email: string }
  | { ok: false; status: number; error: string } {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    return { ok: false, status: 400, error: "Enter a valid email address." };
  }

  const requiredPassword = process.env.AUTH_PASSWORD;
  if (!requiredPassword) {
    return { ok: false, status: 500, error: "Authentication is not configured on this environment." };
  }

  if (!safeCompareStrings(password, requiredPassword)) {
    return { ok: false, status: 401, error: "Invalid email or password." };
  }

  const allowedEmails = configuredAllowedEmails();
  if (allowedEmails.length > 0 && !allowedEmails.includes(normalizedEmail)) {
    return { ok: false, status: 403, error: "This account is not authorized for this workspace." };
  }

  return { ok: true, email: normalizedEmail };
}

export function setSessionCookie(response: NextResponse, email: string): boolean {
  const token = createSessionToken(email);
  if (!token) return false;

  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS
  });

  return true;
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0)
  });
}

export function getSessionFromRequest(request: Request): SessionData | null {
  const cookieHeader = request.headers.get("cookie") || "";
  const token = readCookieValue(cookieHeader, SESSION_COOKIE_NAME);
  if (!token) return null;

  return parseSessionToken(token);
}

export function getOptionalSession(): SessionData | null {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return parseSessionToken(token);
}

export function requireSession(): SessionData {
  const session = getOptionalSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export function authConfigReady(): boolean {
  return Boolean(process.env.AUTH_PASSWORD && getAuthSecret());
}
