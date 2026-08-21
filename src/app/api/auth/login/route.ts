import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { signSession, setSessionCookie, checkPassword } from "@/lib/auth/session";
import { checkRateLimit, recordAttempt } from "@/lib/auth/rate";

const bodySchema = z.object({
  password: z.string().min(1),
});

function getIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "127.0.0.1";
}

export async function POST(req: NextRequest) {
  const ip = getIp(req);
  const limit = checkRateLimit(ip);

  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(limit.retryAfter / 1000)) },
      }
    );
  }

  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  try {
    const ok = await checkPassword(parsed.data.password);
    recordAttempt(ip, ok);

    if (!ok) {
      return NextResponse.json({ ok: false, error: "Incorrect password" }, { status: 401 });
    }

    const token = await signSession();

    await setSessionCookie(token);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Login failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
