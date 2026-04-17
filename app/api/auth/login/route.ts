import { NextResponse } from "next/server";
import { authConfigReady, setSessionCookie, validateCredentials } from "@/lib/auth";

type LoginPayload = {
  email?: string;
  password?: string;
};

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as LoginPayload;
    const email = payload?.email || "";
    const password = payload?.password || "";

    const result = validateCredentials(email, password);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    if (!authConfigReady()) {
      return NextResponse.json(
        { error: "Authentication is missing required environment variables." },
        { status: 500 }
      );
    }

    const response = NextResponse.json({ ok: true, email: result.email });
    const cookieSet = setSessionCookie(response, result.email);

    if (!cookieSet) {
      return NextResponse.json(
        { error: "Authentication is missing required environment variables." },
        { status: 500 }
      );
    }

    return response;
  } catch {
    return NextResponse.json({ error: "Unable to sign in." }, { status: 500 });
  }
}
